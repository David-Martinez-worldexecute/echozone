import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {Pool} from 'pg';
import {createDatabaseResources} from '../src/database/client.ts';
import {parseDatabaseConfig} from '../src/config/database.ts';
import {DomainError} from '../src/core/errors.ts';
import {createApplication} from '../src/app.ts';
import {digestSessionToken} from '../src/modules/auth/session-token.ts';

// Finite synthetic Pool/client scripts only. No fake database, SQL interpreter,
// connection, persistence, listener or network is implemented by this fixture.
// The one default-driver case constructs and closes a real, never-connected Pool.
const PASSWORD='qa-resource-test-password-20261206';
const config=()=>({host:'127.0.0.1',port:55432,database:'echozone_phase5_qa',user:'echozone_qa',password:PASSWORD});
const NOW=1800000000000,OWNER='resource_owner',SESSION='resource_session';
const TOKEN=Buffer.alloc(32,23).toString('base64url'),DIGEST=digestSessionToken(TOKEN);
const ACTOR=Object.freeze({kind:'authenticated',userId:OWNER,sessionId:SESSION});
const PRIVATE='synthetic-private-driver-detail';
const privateError=()=>Object.assign(new Error(PRIVATE+' '+PASSWORD+' '+TOKEN+' SELECT private_table'),{code:'XX000'});
const BEGIN='BEGIN ISOLATION LEVEL READ COMMITTED';
const OWNER_SQL='SELECT id FROM users WHERE id=$1 FOR UPDATE';
const LOCK_SESSION_SQL='SELECT id FROM auth_sessions WHERE id=$1 AND owner_id=$2 AND token_digest=$3 FOR UPDATE';
const SESSION_SQL=`SELECT
  s.id AS "id",
  s.owner_id AS "ownerId",
  s.token_digest AS "tokenDigest",
  s.created_at AS "createdAt",
  s.expires_at AS "expiresAt",
  s.revoked_at AS "revokedAt",
  u.id AS "ownerUserId",
  u.disabled_at AS "ownerDisabledAt"
FROM auth_sessions s
JOIN users u ON u.id = s.owner_id
WHERE s.token_digest = $1
LIMIT 2`;
const LATEST_SQL=`SELECT DISTINCT ON (c."scope")
  c."id" AS "id",
  c."owner_id" AS "ownerId",
  c."sequence" AS "sequence",
  c."scope" AS "scope",
  c."granted" AS "granted",
  c."created_at" AS "createdAt",
  c."revoked_at" AS "revokedAt",
  c."expires_at" AS "expiresAt"
FROM "consent_records" c
WHERE c."owner_id"=$1
ORDER BY c."scope",c."sequence" DESC
LIMIT 3`;
const INSERT_SQL=`INSERT INTO consent_records (id,owner_id,sequence,scope,granted,created_at,revoked_at,expires_at)
VALUES ($1,$2,$3,$4,$5::boolean,$6::timestamptz,NULLIF($7,'')::timestamptz,NULL)
RETURNING id`;
const pgSession=()=>({id:SESSION,ownerId:OWNER,tokenDigest:DIGEST,createdAt:new Date(NOW-1000),expiresAt:new Date(NOW+60000),revokedAt:null,ownerUserId:OWNER,ownerDisabledAt:null});
const pgConsent=()=>({id:'resource_consent',ownerId:OWNER,sequence:'1',scope:'cloud-save',granted:true,createdAt:new Date(NOW-500),revokedAt:null,expiresAt:null});
const query=(text,values,rows=[])=>({text,values,result:{rows}});
const sessionQuery=()=>query(SESSION_SQL,[DIGEST],[pgSession()]);
const latestQuery=()=>query(LATEST_SQL,[OWNER],[pgConsent()]);
const locked=()=>[query(BEGIN,[]),query(OWNER_SQL,[OWNER],[{id:OWNER}]),query(LOCK_SESSION_SQL,[SESSION,OWNER,DIGEST],[{id:SESSION}])];
const append=()=>({id:'resource_append',ownerId:OWNER,sequence:2,scope:'cloud-save',granted:false,createdAt:NOW,revokedAt:NOW,expiresAt:null});
const appendQuery=()=>query(INSERT_SQL,['resource_append',OWNER,'2','cloud-save','false',new Date(NOW).toISOString(),new Date(NOW).toISOString()],[{id:'resource_append'}]);
function deferred() {
  let resolve,reject;
  const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});
  return {promise,resolve,reject};
}
function internal(error) {
  assert(error instanceof DomainError);assert.equal(error.code,'INTERNAL_ERROR');
  assert.equal(error.message,'服务暂时未完成请求。');return true;
}
function invalidPool(error) {
  assert(error instanceof TypeError);assert.equal(error.message,'Explicit database pool capability required.');
  for(const text of [PASSWORD,PRIVATE])assert(!error.message.includes(text));return true;
}
function syntheticPool({poolScript=[],clientScript=[],connectError,connectGate,endImpl,releaseError}={}) {
  const events=[],issues=[],queries=[],releases=[],registrations=[],emitter=new EventEmitter();
  let poolCursor=0,clientCursor=0,connects=0,ends=0;
  async function run(text,values,script,index,receiver,expectedReceiver) {
    queries.push({text,values:Array.isArray(values)?[...values]:values,receiver});events.push(text);
    const expected=script[index];
    try {
      assert.equal(receiver,expectedReceiver);assert(expected,'query exceeded the finite synthetic script');
      assert.equal(text,expected.text);assert(Array.isArray(values));assert(values.every(value=>typeof value==='string'));
      assert.deepEqual(values,expected.values);
    } catch(error) {issues.push(error);throw error;}
    if(expected.wait)await expected.wait;
    if(expected.error)throw expected.error;
    return expected.result;
  }
  const client={
    query(text,values){return run(text,values,clientScript,clientCursor++,this,client);},
    release(...args){assert.equal(this,client);events.push('release');releases.push(args);if(releaseError)throw releaseError;},
  };
  const pool={
    query(text,values){return run(text,values,poolScript,poolCursor++,this,pool);},
    async connect(){assert.equal(this,pool);connects++;events.push('connect');if(connectError)throw connectError;if(connectGate)await connectGate;return client;},
    end(){assert.equal(this,pool);ends++;events.push('end');return endImpl?endImpl():Promise.resolve();},
    on(event,listener){assert.equal(this,pool);assert.equal(event,'error');registrations.push(listener);emitter.on(event,listener);return pool;},
  };
  return {pool,client,events,issues,queries,releases,registrations,
    get connects(){return connects;},get ends(){return ends;},
    emitError(error){return emitter.emit('error',error);},
    done(){assert.deepEqual(issues,[]);assert.equal(poolCursor,poolScript.length);assert.equal(clientCursor,clientScript.length);},
  };
}
function setup(t,options={}) {
  const fixture=syntheticPool(options),seen=[];
  const resources=createDatabaseResources(config(),value=>{seen.push(value);return fixture.pool;});
  t.after(()=>resources.close().catch(()=>{}));
  return Object.assign(fixture,{resources,seen});
}
async function blocked(resources) {
  await assert.rejects(resources.sessionReader.findByTokenDigest(DIGEST),internal);
  await assert.rejects(resources.consentReader.findLatestForOwner(OWNER),internal);
  await assert.rejects(resources.consentTransactions.withTransaction(async()=>assert.fail('closed transaction callback ran')),internal);
}

test('composition reparses a frozen hidden-password config and keeps the exact private pg options',async t=>{
  const parsed=parseDatabaseConfig(config());
  assert(Object.isFrozen(parsed));assert(Object.hasOwn(parsed,'password'));
  assert.equal(Object.getOwnPropertyDescriptor(parsed,'password').enumerable,false);
  assert(!JSON.stringify(parsed).includes(PASSWORD));assert(!JSON.stringify(parsed).includes('password'));
  const fixture=syntheticPool();let seen;
  const resources=createDatabaseResources(parsed,options=>{seen=options;return fixture.pool;});
  t.after(()=>resources.close());
  assert.deepEqual(seen,{...config(),ssl:false,max:5,connectionTimeoutMillis:3000,idleTimeoutMillis:10000,application_name:'echozone-phase5',allowExitOnIdle:true});
  assert(Object.isFrozen(seen));assert.equal(seen.password,PASSWORD);
  assert.equal(Object.getOwnPropertyDescriptor(seen,'password').enumerable,true,'pg must receive the explicit password when it copies options');
  assert.deepEqual(Reflect.ownKeys(resources).sort(),['close','consentReader','consentTransactions','expressionReader','expressionSessionReader','sessionIssuance','sessionReader','sessionRevoker','userReader']);
  for(const value of [resources,resources.sessionReader,resources.sessionRevoker,resources.sessionIssuance,resources.consentReader,resources.consentTransactions,resources.userReader,resources.expressionSessionReader,resources.expressionReader])assert(Object.isFrozen(value));
  assert.deepEqual(JSON.parse(JSON.stringify(resources)),{sessionReader:{},sessionRevoker:{},sessionIssuance:{},consentReader:{},consentTransactions:{},userReader:{},expressionSessionReader:{},expressionReader:{}});
  assert(!JSON.stringify(resources).includes(PASSWORD));assert.equal(fixture.registrations.length,1);
  assert.deepEqual(fixture.events,[]);fixture.done();
});

for(const [name,input] of [
  ['null',null],['array',[]],['missing password',(()=>{const value=config();delete value.password;return value;})()],
  ['wrong port',{...config(),port:5432}],['extra property',{...config(),ssl:false}],
  ['inherited fields',Object.create(config())],['spread loses hidden password',{...parseDatabaseConfig(config())}],
])test('invalid config prevents any factory call: '+name,()=>{
  let calls=0;
  assert.throws(()=>createDatabaseResources(input,()=>{calls++;throw new Error(PRIVATE);}),TypeError);
  assert.equal(calls,0);
});

test('config password getter is never invoked by resource composition',()=>{
  const input=config();let calls=0,reads=0;
  Object.defineProperty(input,'password',{get(){reads++;throw privateError();}});
  assert.throws(()=>createDatabaseResources(input,()=>{calls++;throw privateError();}),TypeError);
  assert.equal(calls,0);assert.equal(reads,0);
});

for(const value of [null,false,1,{},'factory'])test('non-callable pool factory produces fixed TypeError: '+typeof value,()=>{
  assert.throws(()=>createDatabaseResources(config(),value),invalidPool);
});
for(const [name,value] of [['null',null],['undefined',undefined],['boolean',false],['string',PRIVATE],['array',[]],['object',{}]])
  test('malformed pool capability produces fixed TypeError: '+name,()=>assert.throws(()=>createDatabaseResources(config(),()=>value),invalidPool));
for(const method of ['query','connect','end','on'])test('missing '+method+' is fixed and cleanup occurs at most once',async()=>{
  const f=syntheticPool();f.pool[method]=undefined;
  assert.throws(()=>createDatabaseResources(config(),()=>f.pool),invalidPool);
  await Promise.resolve();assert.equal(f.ends,method==='end'?0:1);assert.equal(f.connects,0);assert.equal(f.queries.length,0);
});

test('port getter failure uses fixed error and one cleanup',async()=>{
  const f=syntheticPool();Object.defineProperty(f.pool,'query',{get(){throw privateError();}});
  assert.throws(()=>createDatabaseResources(config(),()=>f.pool),invalidPool);
  await Promise.resolve();assert.equal(f.ends,1);assert.equal(f.connects,0);
});
for(const mode of ['resolve','sync throw','async reject'])test('error-listener registration failure cleans once: '+mode,async()=>{
  const failure=privateError();
  const f=syntheticPool({endImpl:()=>{if(mode==='sync throw')throw failure;return mode==='async reject'?Promise.reject(failure):Promise.resolve();}});
  f.pool.on=function(){assert.equal(this,f.pool);throw failure;};
  assert.throws(()=>createDatabaseResources(config(),()=>f.pool),invalidPool);
  await Promise.resolve();await Promise.resolve();assert.equal(f.ends,1);assert.equal(f.connects,0);f.done();
});

test('factory construction error is preserved when no pool was returned',()=>{
  const failure=privateError();assert.throws(()=>createDatabaseResources(config(),()=>{throw failure;}),error=>error===failure);
});

test('one Pool supplies all real readers and transaction SQL with the original receiver',async t=>{
  const f=setup(t,{poolScript:[sessionQuery(),latestQuery()],clientScript:[...locked(),sessionQuery(),latestQuery(),appendQuery(),query('COMMIT',[])]});
  assert.equal((await f.resources.sessionReader.findByTokenDigest(DIGEST)).id,SESSION);
  assert.equal((await f.resources.consentReader.findLatestForOwner(OWNER))[0].sequence,1);
  const result=await f.resources.consentTransactions.withTransaction(async tx=>{
    await tx.lockIdentity(ACTOR,DIGEST);
    assert.equal((await tx.sessionReader.findByTokenDigest(DIGEST)).id,SESSION);
    assert.equal((await tx.consentReader.findLatestForOwner(OWNER))[0].scope,'cloud-save');
    await tx.append(append());return 'committed';
  });
  assert.equal(result,'committed');assert.equal(f.connects,1);assert.deepEqual(f.releases,[[]]);f.done();
  assert.deepEqual(f.queries.slice(0,2).map(row=>row.receiver),[f.pool,f.pool]);
  assert(f.queries.slice(2).every(row=>row.receiver===f.client));
  assert(!f.queries.some(row=>row.values.includes(TOKEN)||row.values.includes(PASSWORD)));
});

for(const [name,method,args,statement] of [
  ['session','findByTokenDigest',[DIGEST],sessionQuery()],
  ['consent','findLatestForOwner',[OWNER],latestQuery()],
])test('active '+name+' query preserves the original driver error',async t=>{
  const failure=privateError(),f=setup(t,{poolScript:[{...statement,error:failure}]});
  const reader=name==='session'?f.resources.sessionReader:f.resources.consentReader;
  await assert.rejects(reader[method](...args),error=>error===failure);f.done();
});

test('synchronous query throw becomes the same rejection without invalidating other capability state',async t=>{
  const failure=privateError(),pool=syntheticPool();pool.pool.query=function(){assert.equal(this,pool.pool);throw failure;};
  const resources=createDatabaseResources(config(),()=>pool.pool);t.after(()=>resources.close());
  await assert.rejects(resources.sessionReader.findByTokenDigest(DIGEST),error=>error===failure);
  assert.equal(pool.ends,0);
});
for(const mode of ['sync','async'])test(mode+' connect failure preserves the original error and never enters work',async t=>{
  const failure=privateError(),f=syntheticPool({connectError:failure});
  if(mode==='sync')f.pool.connect=function(){throw failure;};
  const resources=createDatabaseResources(config(),()=>f.pool);t.after(()=>resources.close());
  await assert.rejects(resources.consentTransactions.withTransaction(async()=>assert.fail('work ran')),error=>error===failure);
  assert.equal(f.queries.length,0);assert.deepEqual(f.releases,[]);f.done();
});

test('close immediately disables new query/connect and returns one Promise before and after settlement',async t=>{
  const gate=deferred(),f=setup(t,{endImpl:()=>gate.promise});
  const first=f.resources.close(),second=f.resources.close();
  assert.equal(first,second);assert(first instanceof Promise);
  await blocked(f.resources);assert.equal(f.connects,0);assert.equal(f.queries.length,0);assert.equal(f.ends,1);
  gate.resolve();await first;assert.equal(f.resources.close(),first);assert.equal(f.ends,1);f.done();
});
for(const mode of ['sync','async'])test(mode+' end failure is one cached rejected close Promise, without retry',async t=>{
  const failure=privateError(),f=setup(t,{endImpl:()=>{if(mode==='sync')throw failure;return Promise.reject(failure);}});
  let first;assert.doesNotThrow(()=>{first=f.resources.close();});assert.equal(f.resources.close(),first);
  await assert.rejects(first,error=>error===failure);assert.equal(f.resources.close(),first);
  await assert.rejects(f.resources.close(),error=>error===failure);await blocked(f.resources);
  assert.equal(f.ends,1);assert.equal(f.connects,0);f.done();
});

test('idle Pool error is handled silently and all later operations use fixed INTERNAL_ERROR',async t=>{
  const logs=[];for(const method of ['log','warn','error'])t.mock.method(console,method,(...args)=>logs.push(args));
  const f=setup(t);assert.equal(f.registrations.length,1);
  assert.doesNotThrow(()=>f.emitError(privateError()));assert.doesNotThrow(()=>f.emitError(privateError()));
  await blocked(f.resources);assert.deepEqual(logs,[]);assert.equal(f.connects,0);assert.equal(f.ends,0);f.done();
  const close=f.resources.close();await close;assert.equal(f.resources.close(),close);assert.equal(f.ends,1);
  assert.doesNotThrow(()=>f.emitError(privateError()));
});

test('a reader query already in flight can settle after close without granting another query',async t=>{
  const gate=deferred(),f=setup(t,{poolScript:[{...sessionQuery(),wait:gate.promise}]});
  const pending=f.resources.sessionReader.findByTokenDigest(DIGEST),close=f.resources.close();
  await blocked(f.resources);gate.resolve();assert.equal((await pending).id,SESSION);await close;
  assert.equal(f.queries.length,1);assert.equal(f.ends,1);f.done();
});
for(const stop of ['close','idle error'])test('borrowed transaction keeps its existing completion contract after '+stop,async t=>{
  const entered=deferred(),finish=deferred(),f=setup(t,{clientScript:[query(BEGIN,[]),query('COMMIT',[])]});
  const pending=f.resources.consentTransactions.withTransaction(async()=>{entered.resolve();await finish.promise;return 'existing work';});
  await entered.promise;
  let close;if(stop==='close')close=f.resources.close();else assert.doesNotThrow(()=>f.emitError(privateError()));
  await blocked(f.resources);finish.resolve();assert.equal(await pending,'existing work');if(close)await close;
  assert.equal(f.connects,1);assert.deepEqual(f.releases,[[]]);f.done();
});

test('a connect already in flight stays in flight while future connect calls are disabled',async t=>{
  const gate=deferred(),f=setup(t,{connectGate:gate.promise,clientScript:[query(BEGIN,[]),query('COMMIT',[])]});
  const pending=f.resources.consentTransactions.withTransaction(async()=>42),close=f.resources.close();
  await blocked(f.resources);assert.equal(f.connects,1);gate.resolve();assert.equal(await pending,42);await close;
  assert.deepEqual(f.releases,[[]]);assert.equal(f.ends,1);f.done();
});

test('transaction capabilities expire after callback and issue no further SQL',async t=>{
  const f=setup(t,{clientScript:[...locked(),query('COMMIT',[])]});let saved;
  await f.resources.consentTransactions.withTransaction(async tx=>{saved=tx;await tx.lockIdentity(ACTOR,DIGEST);});
  const count=f.queries.length;
  await assert.rejects(saved.lockIdentity(ACTOR,DIGEST),internal);
  await assert.rejects(saved.sessionReader.findByTokenDigest(DIGEST),internal);
  await assert.rejects(saved.consentReader.findLatestForOwner(OWNER),internal);
  await assert.rejects(saved.append(append()),internal);
  assert.equal(f.queries.length,count);assert.deepEqual(f.releases,[[]]);f.done();
});

test('swallowing a transaction operation failure still rolls back the original error',async t=>{
  const failure=privateError(),f=setup(t,{clientScript:[...locked(),{...sessionQuery(),error:failure},query('ROLLBACK',[])]});
  await assert.rejects(f.resources.consentTransactions.withTransaction(async tx=>{
    await tx.lockIdentity(ACTOR,DIGEST);await assert.rejects(tx.sessionReader.findByTokenDigest(DIGEST),error=>error===failure);
  }),error=>error===failure);
  assert(!f.events.includes('COMMIT'));assert.deepEqual(f.releases,[[]]);f.done();
});

test('a missing await leaves pending work and prevents COMMIT through the existing lease guard',async t=>{
  const gate=deferred(),f=setup(t,{clientScript:[...locked(),{...sessionQuery(),wait:gate.promise},query('ROLLBACK',[])]});let unfinished;
  await assert.rejects(f.resources.consentTransactions.withTransaction(async tx=>{
    await tx.lockIdentity(ACTOR,DIGEST);unfinished=tx.sessionReader.findByTokenDigest(DIGEST);
  }),internal);
  gate.resolve();await assert.rejects(unfinished,internal);
  assert(!f.events.includes('COMMIT'));assert.deepEqual(f.releases,[[]]);f.done();
});
for(const stage of ['COMMIT','ROLLBACK'])test('existing '+stage+' failure is not retried by the resource layer',async t=>{
  const failure=privateError(),callbackFailure=new Error('synthetic callback failure');
  const clientScript=stage==='COMMIT'?[query(BEGIN,[]),{...query('COMMIT',[]),error:failure},query('ROLLBACK',[])]:[query(BEGIN,[]),{...query('ROLLBACK',[]),error:failure}];
  const f=setup(t,{clientScript});
  await assert.rejects(f.resources.consentTransactions.withTransaction(async()=>{if(stage==='ROLLBACK')throw callbackFailure;return 'done';}),stage==='ROLLBACK'?internal:error=>error===failure);
  assert.equal(f.events.filter(value=>value===stage).length,1);assert.equal(f.releases.length,1);
  if(stage==='ROLLBACK')internal(f.releases[0][0]);else assert.deepEqual(f.releases,[[]]);f.done();
});

for(const scenario of ['auth query','consent query','transaction connect'])test('real HTTP mapper hides '+scenario+' driver details',async t=>{
  const failure=privateError();
  const poolScript=scenario==='auth query'?[{...sessionQuery(),error:failure}]:scenario==='consent query'?[sessionQuery(),{...latestQuery(),error:failure}]:[sessionQuery()];
  const f=setup(t,{poolScript,connectError:scenario==='transaction connect'?failure:undefined});
  const app=createApplication({sessionReader:f.resources.sessionReader,consentReader:f.resources.consentReader,consentTransactions:f.resources.consentTransactions,clock:()=>NOW});
  t.after(()=>app.close());
  const response=await app.inject({method:scenario==='transaction connect'?'PUT':'GET',url:scenario==='auth query'?'/api/v1/auth/session':'/api/v1/consent',headers:{authorization:'Bearer '+TOKEN},...(scenario==='transaction connect'?{payload:{scope:'cloud-save',granted:true,expectedSequence:0}}:{})});
  assert.equal(response.statusCode,500,response.body);assert.deepEqual(response.json().error,{code:'INTERNAL_ERROR',message:'服务暂时未完成请求。'});
  assert.equal(response.json().data,null);assert.equal(response.json().success,false);
  assert.equal(response.headers['cache-control'],'no-store');assert.equal(response.headers['x-request-id'],response.json().requestId);
  for(const text of [PASSWORD,PRIVATE,TOKEN,DIGEST,OWNER,SESSION,'private_table'])assert(!response.body.includes(text));
  f.done();assert.equal(f.releases.length,0);
});

test('default factory builds a real pg Pool and closes it without query or connect',async t=>{
  let queries=0,connects=0,ends=0,observed;
  const nativeEnd=Pool.prototype.end;
  t.mock.method(Pool.prototype,'query',function(){queries++;assert.fail('default construction must not query');});
  t.mock.method(Pool.prototype,'connect',function(){connects++;assert.fail('default construction must not connect');});
  t.mock.method(Pool.prototype,'end',function(){
    observed=this;ends++;assert(this instanceof Pool);assert.equal(this.totalCount,0);assert.equal(this.idleCount,0);assert.equal(this.waitingCount,0);
    assert.equal(this.options.password,PASSWORD);assert.equal(this.options.host,'127.0.0.1');assert.equal(this.options.port,55432);
    assert.equal(this.options.ssl,false);assert.equal(this.options.max,5);return nativeEnd.call(this);
  });
  const resources=createDatabaseResources(config());
  t.after(()=>resources.close());
  assert.equal(queries,0);assert.equal(connects,0);assert.equal(ends,0);
  const close=resources.close();assert.equal(resources.close(),close);await close;
  assert(observed instanceof Pool);assert.equal(observed.ended,true);assert.equal(resources.close(),close);
  assert.equal(ends,1);assert.equal(queries,0);assert.equal(connects,0);
});
