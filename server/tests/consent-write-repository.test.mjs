import test from 'node:test';
import assert from 'node:assert/strict';
import {DomainError,errorEnvelope} from '../src/core/errors.ts';
import {createPgConsentTransactions} from '../src/modules/consent/write-repository.ts';

// Explicit synthetic Pool/client only. No PostgreSQL, real SQL execution, network or timers.
const BEGIN='BEGIN ISOLATION LEVEL READ COMMITTED';
const OWNER_SQL='SELECT id FROM users WHERE id=$1 FOR UPDATE';
const SESSION_SQL='SELECT id FROM auth_sessions WHERE id=$1 AND owner_id=$2 AND token_digest=$3 FOR UPDATE';
const INSERT_SQL=`INSERT INTO consent_records (id,owner_id,sequence,scope,granted,created_at,revoked_at,expires_at)
VALUES ($1,$2,$3,$4,$5::boolean,$6::timestamptz,NULLIF($7,'')::timestamptz,NULL)
RETURNING id`;
const ACTOR=Object.freeze({kind:'authenticated',userId:'owner_a',sessionId:'session_a'});
const DIGEST='ab'.repeat(32),NOW=1796540000000;
const append=(patch={})=>({id:'consent_a',ownerId:ACTOR.userId,scope:'cloud-save',sequence:1,granted:true,createdAt:NOW,revokedAt:null,expiresAt:null,...patch});
const internal=error=>{assert(error instanceof DomainError);assert.equal(error.code,'INTERNAL_ERROR');assert.equal(error.status,500);return true;};
const auth=error=>{assert(error instanceof DomainError);assert.equal(error.code,'AUTH_REQUIRED');assert.equal(error.status,401);return true;};
function deferred(){let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject};}
function fixture(options={}) {
  const queries=[],releases=[];let connects=0,owner=ACTOR.userId,session=ACTOR.sessionId,digest=DIGEST;
  const client={
    async query(text,values) {
      queries.push({text,values:[...values],receiver:this});
      assert(Array.isArray(values));assert(values.every(value=>typeof value==='string'));
      if(options.query){const result=await options.query(text,values);if(result!==undefined)return result;}
      if(text===OWNER_SQL){owner=values[0];return {rows:[{id:owner}]};}
      if(text===SESSION_SQL){session=values[0];digest=values[2];return {rows:[{id:session}]};}
      if(text.includes('JOIN users'))return {rows:[{id:session,ownerId:owner,tokenDigest:digest,createdAt:new Date(NOW-1000),expiresAt:new Date(NOW+1000),revokedAt:null,ownerUserId:owner,ownerDisabledAt:null}]};
      if(text.includes('SELECT DISTINCT ON'))return {rows:[]};
      if(text===INSERT_SQL)return {rows:[{id:values[0]}]};
      assert([BEGIN,'COMMIT','ROLLBACK'].includes(text),'unexpected synthetic statement');return {rows:[]};
    },
    release(...args){releases.push({args,receiver:this});if(options.releaseError)throw options.releaseError;},
  };
  const pool={async connect(){connects++;if(options.connectError)throw options.connectError;return client;}};
  return {client,pool,manager:createPgConsentTransactions(pool),queries,releases,get connects(){return connects;}};
}
const statements=f=>f.queries.map(row=>row.text);
const count=(f,text)=>statements(f).filter(value=>value===text).length;
async function locked(f,work){return f.manager.withTransaction(async tx=>{await tx.lockIdentity(ACTOR,DIGEST);return work(tx);});}
function rolledBack(f){assert.equal(count(f,'ROLLBACK'),1);assert.equal(count(f,'COMMIT'),0);assert.equal(f.releases.length,1);}
async function escapedRejects(tx,f){
  const before=f.queries.length;
  for(const action of [()=>tx.lockIdentity(ACTOR,DIGEST),()=>tx.sessionReader.findByTokenDigest(DIGEST),()=>tx.consentReader.findLatestForOwner(ACTOR.userId),()=>tx.append(append())])await assert.rejects(action,internal);
  assert.equal(f.queries.length,before);
}

test('construction is inert and invalid work never borrows a client',async()=>{
  let reads=0;const pool={get connect(){reads++;throw new Error('construction read');}};
  const manager=createPgConsentTransactions(pool);assert(Object.isFrozen(manager));assert.equal(reads,0);
  const f=fixture();await assert.rejects(()=>f.manager.withTransaction(null),internal);assert.equal(f.connects,0);
});

test('one client owns BEGIN, callback, COMMIT and one release with preserved callback value',async()=>{
  const f=fixture(),value={id:'work_result'};
  assert.strictEqual(await f.manager.withTransaction(async tx=>{assert(Object.isFrozen(tx));assert(Object.isFrozen(tx.sessionReader));assert(Object.isFrozen(tx.consentReader));return value;}),value);
  assert.deepEqual(statements(f),[BEGIN,'COMMIT']);assert.equal(f.connects,1);assert.equal(f.releases.length,1);assert.deepEqual(f.releases[0].args,[]);
  assert(f.queries.every(row=>row.receiver===f.client));assert.strictEqual(f.releases[0].receiver,f.client);
});

test('identity locks are owner then session and all strict readers use the same client',async()=>{
  const f=fixture();
  await locked(f,async tx=>{
    const session=await tx.sessionReader.findByTokenDigest(DIGEST);assert.equal(session.ownerId,ACTOR.userId);assert.equal(session.id,ACTOR.sessionId);
    assert.deepEqual(await tx.consentReader.findLatestForOwner(ACTOR.userId),[]);
    await tx.append(append());
  });
  assert.equal(f.connects,1);assert.equal(f.queries.length,7);assert.deepEqual(statements(f).slice(0,3),[BEGIN,OWNER_SQL,SESSION_SQL]);
  assert.deepEqual(f.queries[1].values,[ACTOR.userId]);assert.deepEqual(f.queries[2].values,[ACTOR.sessionId,ACTOR.userId,DIGEST]);
  assert.deepEqual(f.queries[3].values,[DIGEST]);assert.deepEqual(f.queries[4].values,[ACTOR.userId]);assert(f.queries.every(row=>row.receiver===f.client));
});

test('both scopes grant and revoke with fixed SQL, string-only parameters and explicit NULL expiry',async()=>{
  for(const scope of ['cloud-save','ai-analysis'])for(const granted of [true,false]){
    const f=fixture(),record=Object.freeze(append({scope,granted,revokedAt:granted?null:NOW}));
    await locked(f,tx=>tx.append(record));
    const insertion=f.queries.find(row=>row.text===INSERT_SQL);
    assert.deepEqual(insertion.values,['consent_a',ACTOR.userId,'1',scope,granted?'true':'false',new Date(NOW).toISOString(),granted?'':new Date(NOW).toISOString()]);
    assert.equal(count(f,INSERT_SQL),1);assert.equal(count(f,'COMMIT'),1);assert.equal(f.releases.length,1);
  }
});

test('maximum safe sequence and full Date millisecond bounds remain exact',async()=>{
  for(const createdAt of [-8640000000000000,-1,0,8640000000000000]){
    const f=fixture();await locked(f,tx=>tx.append(append({createdAt,sequence:Number.MAX_SAFE_INTEGER,granted:false,revokedAt:createdAt})));
    const insertion=f.queries.find(row=>row.text===INSERT_SQL);assert.equal(insertion.values[2],'9007199254740991');assert.equal(insertion.values[5],new Date(createdAt).toISOString());assert.equal(insertion.values[6],insertion.values[5]);
  }
});

test('matching repeat lock is idempotent and owner, session or digest rebinding never queries',async()=>{
  const success=fixture();await locked(success,tx=>tx.lockIdentity(ACTOR,DIGEST));assert.deepEqual(statements(success),[BEGIN,OWNER_SQL,SESSION_SQL,'COMMIT']);
  for(const [actor,digest] of [[{...ACTOR,userId:'owner_b'},DIGEST],[{...ACTOR,sessionId:'session_b'},DIGEST],[ACTOR,'cd'.repeat(32)]]){
    const f=fixture();await assert.rejects(()=>locked(f,tx=>tx.lockIdentity(actor,digest)),internal);assert.equal(count(f,OWNER_SQL),1);assert.equal(count(f,SESSION_SQL),1);rolledBack(f);
  }
});

test('append and readers require a completed identity lock before any data query',async()=>{
  for(const action of [tx=>tx.append(append()),tx=>tx.sessionReader.findByTokenDigest(DIGEST),tx=>tx.consentReader.findLatestForOwner(ACTOR.userId)]){
    const f=fixture();await assert.rejects(()=>f.manager.withTransaction(action),internal);assert.deepEqual(statements(f),[BEGIN,'ROLLBACK']);assert.equal(f.releases.length,1);
  }
});

test('locked reader owner and digest cannot be replaced',async()=>{
  for(const action of [tx=>tx.consentReader.findLatestForOwner('owner_b'),tx=>tx.sessionReader.findByTokenDigest('cd'.repeat(32))]){
    const f=fixture();await assert.rejects(()=>locked(f,action),internal);assert.deepEqual(statements(f),[BEGIN,OWNER_SQL,SESSION_SQL,'ROLLBACK']);
  }
});

test('invalid principal data and digest are rejected without lock queries or getter invocation',async()=>{
  let reads=0;const getter={...ACTOR};Object.defineProperty(getter,'userId',{get(){reads++;throw new Error('identity getter');}});
  for(const actor of [null,{},[],{...ACTOR,kind:'anonymous'},Object.create(ACTOR),getter,{...ACTOR,extra:true},{...ACTOR,userId:''}]){
    const f=fixture();await assert.rejects(()=>f.manager.withTransaction(tx=>tx.lockIdentity(actor,DIGEST)),auth);assert.deepEqual(statements(f),[BEGIN,'ROLLBACK']);
  }
  for(const digest of [null,'',DIGEST.toUpperCase(),'x'.repeat(64),{},DIGEST+'0']){
    const f=fixture();await assert.rejects(()=>f.manager.withTransaction(tx=>tx.lockIdentity(ACTOR,digest)),internal);assert.deepEqual(statements(f),[BEGIN,'ROLLBACK']);
  }
  assert.equal(reads,0);
});

test('zero-row owner or session lock is AUTH_REQUIRED with no later statements',async()=>{
  for(const missing of [OWNER_SQL,SESSION_SQL]){
    const f=fixture({query(text){if(text===missing)return {rows:[]};}});
    await assert.rejects(()=>locked(f,async()=>{}),auth);rolledBack(f);
    assert.equal(count(f,SESSION_SQL),missing===OWNER_SQL?0:1);
  }
});

test('bad lock result shapes use fixed INTERNAL_ERROR without getter reads',async()=>{
  let reads=0;const getterResult={};Object.defineProperty(getterResult,'rows',{get(){reads++;return [];}});
  const getterId={};Object.defineProperty(getterId,'id',{get(){reads++;return ACTOR.userId;}});
  const slot=Array(1);Object.defineProperty(slot,'0',{get(){reads++;return {id:ACTOR.userId};}});
  const bad=[null,{},getterResult,{rows:null},{rows:{}},{rows:[{id:ACTOR.userId},{id:ACTOR.userId}]},{rows:Array(1)},{rows:slot},{rows:[getterId]},{rows:[Object.create({id:ACTOR.userId})]},{rows:[{id:'owner_b'}]},{rows:[{id:1}]}];
  for(const result of bad){const f=fixture({query(text){if(text===OWNER_SQL)return result;}});await assert.rejects(()=>locked(f,async()=>{}),internal);rolledBack(f);assert.equal(count(f,SESSION_SQL),0);}
  assert.equal(reads,0);
});

test('append validates all own fields, owner, strict Boolean, scope, sequence and time relations',async()=>{
  let reads=0;const getter=append();Object.defineProperty(getter,'id',{get(){reads++;throw new Error('append getter');}});
  const missing=append();delete missing.expiresAt;const symbol=append();symbol[Symbol('extra')]=true;
  const patches=[{id:''},{ownerId:'owner_b'},{scope:'other'},{sequence:0},{sequence:-1},{sequence:1.5},{sequence:Number.MAX_SAFE_INTEGER+1},{sequence:'1'},{sequence:1n},{granted:'false'},{granted:0},{createdAt:NaN},{createdAt:Infinity},{createdAt:1.5},{createdAt:8640000000000001},{expiresAt:NOW+1},{revokedAt:NOW},{granted:false,revokedAt:null},{granted:false,revokedAt:NOW-1},{granted:false,revokedAt:'date'}];
  for(const record of [...patches.map(patch=>append(patch)),null,[],missing,getter,Object.create(append()),{...append(),extra:true},symbol]){
    const f=fixture();await assert.rejects(()=>locked(f,tx=>tx.append(record)),internal);assert.equal(count(f,INSERT_SQL),0);rolledBack(f);
  }
  assert.equal(reads,0);
});

test('INSERT return must be one own-data row with the matching id',async()=>{
  let reads=0;const getter={};Object.defineProperty(getter,'id',{get(){reads++;return 'consent_a';}});
  for(const result of [null,{}, {rows:[]},{rows:[{id:'other'}]},{rows:[{id:'consent_a'},{id:'consent_a'}]},{rows:[getter]},{rows:[Object.create({id:'consent_a'})]},{rows:Array(1)}]){
    const f=fixture({query(text){if(text===INSERT_SQL)return result;}});await assert.rejects(()=>locked(f,tx=>tx.append(append())),internal);assert.equal(count(f,INSERT_SQL),1);rolledBack(f);
  }
  assert.equal(reads,0);
});

test('existing strict session and consent readers validate results on the leased client',async()=>{
  for(const kind of ['wrong-session','bad-consent-sequence']){
    const f=fixture({query(text){
      if(kind==='wrong-session' && text.includes('JOIN users'))return {rows:[{id:'session_b',ownerId:ACTOR.userId,tokenDigest:DIGEST,createdAt:new Date(NOW-1),expiresAt:new Date(NOW+1),revokedAt:null,ownerUserId:ACTOR.userId,ownerDisabledAt:null}]};
      if(kind==='bad-consent-sequence' && text.includes('SELECT DISTINCT ON'))return {rows:[{id:'consent_a',ownerId:ACTOR.userId,sequence:'9007199254740992',scope:'cloud-save',granted:true,createdAt:new Date(NOW-1),revokedAt:null,expiresAt:null}]};
    }});
    await assert.rejects(()=>locked(f,tx=>kind==='wrong-session'?tx.sessionReader.findByTokenDigest(DIGEST):tx.consentReader.findLatestForOwner(ACTOR.userId)),internal);rolledBack(f);
  }
});

test('callback and query failures preserve their objects and common envelope hides details',async()=>{
  for(const stage of ['work','owner','session','reader','insert']){
    const detail=new Error('private SQL detail '+stage),f=fixture({query(text){if((stage==='owner'&&text===OWNER_SQL)||(stage==='session'&&text===SESSION_SQL)||(stage==='reader'&&text.includes('JOIN users'))||(stage==='insert'&&text===INSERT_SQL))throw detail;}});
    await assert.rejects(()=>locked(f,async tx=>{if(stage==='work')throw detail;if(stage==='reader')await tx.sessionReader.findByTokenDigest(DIGEST);if(stage==='insert')await tx.append(append());}),error=>{assert.strictEqual(error,detail);const mapped=errorEnvelope(error,'req_fixture');assert.equal(mapped.status,500);assert(!JSON.stringify(mapped).includes('private SQL'));return true;});rolledBack(f);
  }
});

test('connect failure never invokes query or release',async()=>{
  const detail=new Error('connect detail'),f=fixture({connectError:detail});let called=false;
  await assert.rejects(()=>f.manager.withTransaction(async()=>{called=true;}),error=>error===detail);assert.equal(called,false);assert.equal(f.connects,1);assert.equal(f.queries.length,0);assert.equal(f.releases.length,0);
});

test('BEGIN failure preserves the error, skips callback and ROLLBACK, releases exactly once',async()=>{
  const detail=new Error('begin detail'),f=fixture({query(text){if(text===BEGIN)throw detail;}});let called=false;
  await assert.rejects(()=>f.manager.withTransaction(async()=>{called=true;}),error=>error===detail);assert.equal(called,false);assert.deepEqual(statements(f),[BEGIN]);assert.equal(f.releases.length,1);
});

test('COMMIT failure preserves its original uncertain outcome and is never retried',async()=>{
  const detail=new Error('commit outcome unknown'),f=fixture({query(text){if(text==='COMMIT')throw detail;}});let called=0;
  await assert.rejects(()=>locked(f,async tx=>{called++;await tx.append(append());}),error=>error===detail);
  assert.equal(called,1);assert.equal(count(f,'COMMIT'),1);assert.equal(count(f,'ROLLBACK'),1);assert.equal(f.releases.length,1);assert.equal(count(f,INSERT_SQL),1);
  // The synthetic INSERT call is recorded; there is deliberately no assertion of zero durable writes.
});

test('ROLLBACK failure returns fixed error and discards the client with that Error',async()=>{
  const secret=new Error('rollback private'),f=fixture({query(text){if(text==='ROLLBACK')throw secret;}});let thrown;
  await assert.rejects(()=>locked(f,async()=>{throw new Error('work private');}),error=>{internal(error);thrown=error;assert(!error.message.includes('private'));return true;});
  assert.equal(count(f,'ROLLBACK'),1);assert.equal(f.releases.length,1);assert.strictEqual(f.releases[0].args[0],thrown);
});

test('release failures are attempted once and never mask an existing callback or COMMIT failure',async()=>{
  const releaseError=new Error('release private'),f=fixture({releaseError});
  await assert.rejects(()=>locked(f,async()=>{}),internal);assert.equal(f.releases.length,1);assert.equal(count(f,'COMMIT'),1);assert.equal(count(f,'ROLLBACK'),0);
  for(const stage of ['work','commit']){
    const primary=new Error(stage+' primary'),g=fixture({releaseError,query(text){if(stage==='commit'&&text==='COMMIT')throw primary;}});
    await assert.rejects(()=>locked(g,async()=>{if(stage==='work')throw primary;}),error=>error===primary);assert.equal(g.releases.length,1);assert.equal(count(g,'ROLLBACK'),1);
  }
  const g=fixture({releaseError,query(text){if(text==='ROLLBACK')throw new Error('rollback private');}});let discarded;
  await assert.rejects(()=>locked(g,async()=>{throw new Error('work');}),error=>{internal(error);discarded=error;return true;});assert.strictEqual(g.releases[0].args[0],discarded);assert.equal(g.releases.length,1);
});

test('all escaped capabilities reject without another query after successful callback completion',async()=>{
  const f=fixture();let captured;
  await locked(f,async tx=>{captured=tx;});await escapedRejects(captured,f);assert.equal(f.releases.length,1);
});

test('capabilities are invalid while COMMIT is pending, before finally releases the client',async()=>{
  const started=deferred(),finish=deferred(),f=fixture({query(text){if(text==='COMMIT'){started.resolve();return finish.promise;}}});let captured;
  const result=locked(f,async tx=>{captured=tx;return 'done';});await started.promise;
  await escapedRejects(captured,f);assert.equal(f.releases.length,0);finish.resolve({rows:[]});assert.equal(await result,'done');assert.equal(f.releases.length,1);
});

test('all escaped capabilities reject after callback failure and rollback failure',async()=>{
  for(const rollbackFails of [false,true]){
    const f=fixture({query(text){if(rollbackFails&&text==='ROLLBACK')throw new Error('rollback');}});let captured;
    await assert.rejects(()=>locked(f,async tx=>{captured=tx;throw new DomainError('AUTH_REQUIRED');}),rollbackFails?internal:auth);await escapedRejects(captured,f);assert.equal(f.releases.length,1);
  }
});

test('swallowing an operation failure cannot accidentally COMMIT a poisoned transaction',async()=>{
  const f=fixture();let original;
  await assert.rejects(()=>locked(f,async tx=>{try{await tx.append(append({ownerId:'owner_b'}));}catch(error){original=error;}return 'ignored';}),error=>error===original);rolledBack(f);
});

test('callback cannot leave an unawaited lock to query another row after its lease ends',async()=>{
  const reply=deferred(),f=fixture({query(text){if(text===OWNER_SQL)return reply.promise;}});let operation;
  await assert.rejects(()=>f.manager.withTransaction(async tx=>{operation=tx.lockIdentity(ACTOR,DIGEST);}),internal);
  assert.equal(count(f,OWNER_SQL),1);assert.equal(count(f,SESSION_SQL),0);assert.equal(count(f,'ROLLBACK'),1);assert.equal(f.releases.length,1);
  reply.resolve({rows:[{id:ACTOR.userId}]});await assert.rejects(()=>operation,internal);assert.equal(count(f,SESSION_SQL),0);
});

test('two simultaneous transactions keep different clients and identity bindings separate',async()=>{
  const left=fixture(),right=fixture(),clients=[left.client,right.client];let connects=0;
  const manager=createPgConsentTransactions({async connect(){const client=clients[connects++];assert(client);return client;}});
  const actorB={...ACTOR,userId:'owner_b',sessionId:'session_b'},digestB='cd'.repeat(32);
  await Promise.all([[ACTOR,DIGEST],[actorB,digestB]].map(([actor,digest])=>manager.withTransaction(async tx=>{await tx.lockIdentity(actor,digest);await tx.append(append({ownerId:actor.userId}));})));
  assert.equal(connects,2);assert(left.queries.every(row=>row.receiver===left.client));assert(right.queries.every(row=>row.receiver===right.client));assert.equal(left.releases.length,1);assert.equal(right.releases.length,1);
  assert.deepEqual(left.queries[2].values,[ACTOR.sessionId,ACTOR.userId,DIGEST]);assert.deepEqual(right.queries[2].values,[actorB.sessionId,actorB.userId,digestB]);
});
