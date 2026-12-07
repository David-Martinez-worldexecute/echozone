import test from 'node:test';
import assert from 'node:assert/strict';
import {createApplication} from '../src/app.ts';
import {digestSessionToken} from '../src/modules/auth/session-token.ts';
import {createPgConsentTransactions} from '../src/modules/consent/write-repository.ts';

// Real Fastify -> write route -> changeConsent -> createPgConsentTransactions.
// Only Pool/client are synthetic: a finite statement/parameter/result script.
// This fixture has no database, SQL interpreter, persistence, listener or network.
const NOW=1800000000000,OWNER='owner_http_a',SESSION='session_http_a';
const TOKEN=Buffer.alloc(32,19).toString('base64url'),DIGEST=digestSessionToken(TOKEN);
const AUTH={authorization:'Bearer '+TOKEN};
const PATH='/api/v1/consent',MAX=Number.MAX_SAFE_INTEGER;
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
const LEAK='synthetic-private-sql-detail';
const privateFailure=()=>new Error(LEAK+' '+TOKEN+' '+DIGEST+' SELECT secret FROM internal_table');
const change=(patch={})=>({scope:'cloud-save',granted:true,expectedSequence:0,...patch});
const storedSession=(patch={})=>({id:SESSION,ownerId:OWNER,tokenDigest:DIGEST,createdAt:NOW-1000,expiresAt:NOW+60000,revokedAt:null,owner:{id:OWNER,disabledAt:null},...patch});
const pgSession=(patch={})=>({id:SESSION,ownerId:OWNER,tokenDigest:DIGEST,createdAt:new Date(NOW-1000),expiresAt:new Date(NOW+60000),revokedAt:null,ownerUserId:OWNER,ownerDisabledAt:null,...patch});
const pgConsent=(patch={})=>({id:'historical_cloud_1',ownerId:OWNER,sequence:'1',scope:'cloud-save',granted:true,createdAt:new Date(NOW-500),revokedAt:null,expiresAt:null,...patch});
const query=(text,values,rows=[])=>({text,values,result:{rows}});
const sessionQuery=(patch={})=>query(SESSION_SQL,[DIGEST],[pgSession(patch)]);
const latestQuery=(rows=[])=>query(LATEST_SQL,[OWNER],rows);
const entry=()=>[query(BEGIN,[]),query(OWNER_SQL,[OWNER],[{id:OWNER}]),query(LOCK_SESSION_SQL,[SESSION,OWNER,DIGEST],[{id:SESSION}])];
function insertQuery(input,at=NOW) {
  return {text:INSERT_SQL,values(values){
    assert.equal(values.length,7);
    assert.match(values[0],/^cns_[a-f0-9-]{36}$/);
    assert.deepEqual(values.slice(1),[OWNER,String(input.expectedSequence+1),input.scope,input.granted?'true':'false',new Date(at).toISOString(),input.granted?'':new Date(at).toISOString()]);
  },result(values){return {rows:[{id:values[0]}]};}};
}
const beforeInsert=(rows=[])=>[...entry(),sessionQuery(),latestQuery(rows),sessionQuery()];
const successScript=(input=change(),rows=[],at=NOW)=>[...beforeInsert(rows),insertQuery(input,at),sessionQuery(),query('COMMIT',[])];

function syntheticPg(script=[],options={}) {
  const queries=[],events=[],releases=[],issues=[];let cursor=0,connects=0;
  const client={
    async query(text,values) {
      queries.push({text,values:Array.isArray(values)?[...values]:values,receiver:this});
      events.push(text);
      const expected=script[cursor++];
      try {
        assert.equal(this,client);assert(Array.isArray(values));
        assert(values.every(value=>typeof value==='string'));
        assert(expected,'unexpected query beyond the finite synthetic script');
        assert.equal(text,expected.text);
        if(typeof expected.values==='function')expected.values(values);
        else assert.deepEqual(values,expected.values);
      } catch(error) {issues.push(error);throw error;}
      if(expected.error)throw expected.error;
      return typeof expected.result==='function'?expected.result(values):expected.result;
    },
    release(...args) {events.push('release');releases.push({args,receiver:this});if(options.releaseError)throw options.releaseError;},
  };
  const pool={async connect(){events.push('connect');connects++;if(options.connectError)throw options.connectError;return client;}};
  const transactions=createPgConsentTransactions(pool);
  return {client,pool,transactions,queries,events,releases,get connects(){return connects;},done({connections=1,releaseCount=1}={}){
    assert.deepEqual(issues,[],'the scripted SQL contract itself must not fail');
    assert.equal(cursor,script.length,'all and only scripted queries must execute');
    assert.equal(connects,connections);assert.equal(releases.length,releaseCount);
    assert(releases.every(row=>row.receiver===client));
  }};
}
function setup(t,{script=[],session=storedSession(),lookup,clock=()=>NOW,consentReader,enabled=true,...pgOptions}={}) {
  const pg=syntheticPg(script,pgOptions),identities=[];
  const sessionReader={async findByTokenDigest(digest){identities.push(digest);return lookup?lookup(digest,identities.length):session;}};
  const options={sessionReader,clock};
  if(enabled)options.consentTransactions=pg.transactions;
  if(consentReader!==undefined)options.consentReader=consentReader;
  const app=createApplication(options);t.after(()=>app.close());
  return Object.assign(pg,{app,identities});
}
const put=(app,input=change(),options={})=>app.inject({method:'PUT',url:PATH,headers:AUTH,payload:input,...options});
function envelope(response,status,code) {
  assert.equal(response.statusCode,status,response.body);
  const body=response.json();
  assert.deepEqual(Object.keys(body).sort(),['data','error','requestId','success']);
  assert.match(body.requestId,/^req_[a-f0-9-]{36}$/);
  assert.equal(response.headers['x-request-id'],body.requestId);
  assert.equal(response.headers['cache-control'],'no-store');
  assert.equal(response.headers.pragma,'no-cache');
  assert.equal(response.headers['x-content-type-options'],'nosniff');
  assert.match(response.headers['content-type'],/^application\/json/);
  for(const secret of [TOKEN,DIGEST,OWNER,SESSION,LEAK,'internal_table'])assert(!response.body.includes(secret));
  if(code){
    assert.equal(body.success,false);assert.equal(body.data,null);
    assert.deepEqual(Object.keys(body.error).sort(),['code','message']);assert.equal(body.error.code,code);
    if(code==='INTERNAL_ERROR')assert.equal(body.error.message,'服务暂时未完成请求。');
  }else {assert.equal(body.success,true);assert.equal(body.error,null);}
  return body.data;
}
function view(scope,granted,sequence) {return {scope,granted,status:granted?'granted':'revoked',sequence,expiresAt:null};}
function idle(f) {f.done({connections:0,releaseCount:0});assert.deepEqual(f.events,[]);}
function rolledBack(f) {
  f.done();assert.equal(f.events.filter(value=>value==='ROLLBACK').length,1);
  assert(!f.events.includes('COMMIT'));assert.equal(f.events.at(-1),'release');
}

for(const scope of ['cloud-save','ai-analysis'])for(const granted of [true,false]) {
  test('PUT actual SQL transaction: '+scope+' '+(granted?'grant':'revoke'),async t=>{
    const input=change({scope,granted}),f=setup(t,{script:successScript(input)});
    assert.equal(f.connects,0,'composition must be inert');
    const result=envelope(await put(f.app,input),200);
    assert.deepEqual(result,view(scope,granted,1));
    assert.deepEqual(Object.keys(result).sort(),['expiresAt','granted','scope','sequence','status']);
    assert.deepEqual(f.identities,[DIGEST]);f.done();
    assert.deepEqual(f.events,['connect',BEGIN,OWNER_SQL,LOCK_SESSION_SQL,SESSION_SQL,LATEST_SQL,SESSION_SQL,INSERT_SQL,SESSION_SQL,'COMMIT','release']);
    assert(f.queries.every(row=>row.receiver===f.client));
    assert(f.queries.every(row=>!row.values.includes(TOKEN)));
    assert.equal(f.releases[0].args.length,0);assert.equal(f.app.server.listening,false);
  });
}

test('two purposes keep independent sequences and append grant/revoke history',async t=>{
  const cloud1=pgConsent(),ai1=pgConsent({id:'historical_ai_1',scope:'ai-analysis'});
  const cloud2=pgConsent({id:'historical_cloud_2',sequence:'2',granted:false,revokedAt:new Date(NOW-250)});
  const snapshots=structuredClone([cloud1,ai1,cloud2]);
  const decisions=[change(),change({scope:'ai-analysis'}),change({granted:false,expectedSequence:1}),change({scope:'ai-analysis',granted:false,expectedSequence:1})];
  // Each latest-result array is declared explicitly; the fixture does not maintain a database.
  const latest=[[],[cloud1],[cloud1,ai1],[cloud2,ai1]];
  const f=setup(t,{script:decisions.flatMap((input,index)=>successScript(input,latest[index]))});
  for(const input of decisions)assert.deepEqual(envelope(await put(f.app,input),200),view(input.scope,input.granted,input.expectedSequence+1));
  f.done({connections:4,releaseCount:4});
  const inserts=f.queries.filter(row=>row.text===INSERT_SQL);
  assert.equal(inserts.length,4);assert.equal(new Set(inserts.map(row=>row.values[0])).size,4);
  assert.deepEqual(inserts.map(row=>row.values.slice(2,5)),[['1','cloud-save','true'],['1','ai-analysis','true'],['2','cloud-save','false'],['2','ai-analysis','false']]);
  assert.deepEqual([cloud1,ai1,cloud2],snapshots,'historical fixture rows must remain unchanged');
  assert(!f.queries.some(row=>/^(UPDATE|DELETE|UPSERT)\b/.test(row.text)));
});

for(const [name,expectedSequence,rows] of [
  ['absent scope with nonzero version',1,[]],
  ['stale zero version',0,[pgConsent()]],
  ['stale existing version',1,[pgConsent({sequence:'2'})]],
  ['saturated safe sequence',MAX,[pgConsent({sequence:String(MAX)})]],
])test('PUT optimistic conflict: '+name,async t=>{
  const f=setup(t,{script:[...beforeInsert(rows),query('ROLLBACK',[])]});
  envelope(await put(f.app,change({expectedSequence})),409,'REVISION_CONFLICT');
  rolledBack(f);assert(!f.events.includes(INSERT_SQL));
});

test('PUT safe integer upper boundary can be reached exactly once',async t=>{
  const input=change({expectedSequence:MAX-1}),rows=[pgConsent({sequence:String(MAX-1)})];
  const f=setup(t,{script:successScript(input,rows)});
  assert.deepEqual(envelope(await put(f.app,input),200),view('cloud-save',true,MAX));f.done();
});

const invalidBodies=[
  ['null',null],['array',[]],['scalar string','cloud-save'],['scalar number',0],['empty object',{}],
  ['missing scope',{granted:true,expectedSequence:0}],['missing granted',{scope:'cloud-save',expectedSequence:0}],
  ['missing version',{scope:'cloud-save',granted:true}],['unknown scope',change({scope:'other'})],
  ['scope case folding',change({scope:'CLOUD-SAVE'})],['scope array',change({scope:['cloud-save']})],
  ['scope object',change({scope:{value:'cloud-save'}})],['string boolean',change({granted:'true'})],
  ['number boolean',change({granted:1})],['null boolean',change({granted:null})],
  ['string version',change({expectedSequence:'0'})],['null version',change({expectedSequence:null})],
  ['boolean version',change({expectedSequence:false})],['negative version',change({expectedSequence:-1})],
  ['fractional version',change({expectedSequence:0.5})],['unsafe version',change({expectedSequence:MAX+1})],
  ['very large version',change({expectedSequence:1e100})],
];
for(const [name,input] of invalidBodies)test('PUT strict body rejects '+name+' before connect',async t=>{
  const f=setup(t);
  envelope(await put(f.app,JSON.stringify(input),{headers:{...AUTH,'content-type':'application/json'}}),422,'INPUT_INVALID');
  idle(f);assert.deepEqual(f.identities,[]);
});

for(const key of ['ownerId','userId','sessionId','principal','token','sequence','status','expiresAt','createdAt','revokedAt']) {
  test('PUT rejects caller body field '+key+' before connect',async t=>{
    const f=setup(t);
    envelope(await put(f.app,{...change(),[key]:'caller-controlled-private-value'}),422,'INPUT_INVALID');
    idle(f);assert.deepEqual(f.identities,[]);
  });
}
for(const querystring of ['ownerId=other','scope=cloud-save','granted=true','expectedSequence=0','extra=1&extra=2']) {
  test('PUT closed query rejects '+querystring+' before connect',async t=>{
    const f=setup(t);envelope(await put(f.app,change(),{url:PATH+'?'+querystring}),422,'INPUT_INVALID');
    idle(f);assert.deepEqual(f.identities,[]);
  });
}

test('PUT requires a body and does not open a connection for an absent body',async t=>{
  const f=setup(t);envelope(await f.app.inject({method:'PUT',url:PATH,headers:AUTH}),422,'INPUT_INVALID');idle(f);
});
for(const [name,payload,status,code,contentType] of [
  ['malformed JSON','{"scope":',400,'BAD_REQUEST','application/json'],
  ['empty JSON','',400,'BAD_REQUEST','application/json'],
  ['oversize JSON',JSON.stringify({...change(),extra:'x'.repeat(17000)}),413,'PAYLOAD_TOO_LARGE','application/json'],
  ['unsupported XML','<consent/>',415,'UNSUPPORTED_MEDIA_TYPE','application/xml'],
])test('PUT framework '+name+' keeps common envelope and never connects',async t=>{
  const f=setup(t);
  envelope(await put(f.app,payload,{headers:{...AUTH,'content-type':contentType}}),status,code);idle(f);
});

for(const [name,headers] of [
  ['missing header',{}],['cookie and forged identity only',{cookie:'session='+TOKEN,'x-owner-id':OWNER,'x-session-id':SESSION}],
  ['wrong scheme',{authorization:'Basic '+TOKEN}],['lowercase scheme',{authorization:'bearer '+TOKEN}],
  ['double space',{authorization:'Bearer  '+TOKEN}],['tab separator',{authorization:'Bearer\t'+TOKEN}],
  ['trailing space',{authorization:'Bearer '+TOKEN+' '}],['short token',{authorization:'Bearer short'}],
  ['noncanonical token',{authorization:'Bearer '+TOKEN.slice(0,-1)+'B'}],
])test('PUT strict authentication rejects '+name+' before connect',async t=>{
  const f=setup(t);envelope(await put(f.app,change(),{headers}),401,'AUTH_REQUIRED');idle(f);
  assert.deepEqual(f.identities,[]);
});
for(const [name,candidate] of [
  ['missing session',null],['forged digest',storedSession({tokenDigest:'ab'.repeat(32)})],
  ['revoked session',storedSession({revokedAt:NOW-1})],['disabled owner',storedSession({owner:{id:OWNER,disabledAt:NOW-1}})],
  ['expired session',storedSession({expiresAt:NOW})],['future session',storedSession({createdAt:NOW+1})],
  ['cross owner session',storedSession({owner:{id:'other_owner',disabledAt:null}})],
])test('PUT pretransaction authentication rejects '+name,async t=>{
  const f=setup(t,{session:candidate});envelope(await put(f.app),401,'AUTH_REQUIRED');idle(f);assert.deepEqual(f.identities,[DIGEST]);
});

for(const [name,script,status,code] of [
  ['owner lock absent',[query(BEGIN,[]),query(OWNER_SQL,[OWNER],[]),query('ROLLBACK',[])],401,'AUTH_REQUIRED'],
  ['owner lock cross owner',[query(BEGIN,[]),query(OWNER_SQL,[OWNER],[{id:'other_owner'}]),query('ROLLBACK',[])],500,'INTERNAL_ERROR'],
  ['session lock absent',[...entry().slice(0,2),query(LOCK_SESSION_SQL,[SESSION,OWNER,DIGEST],[]),query('ROLLBACK',[])],401,'AUTH_REQUIRED'],
  ['session lock changed',[...entry().slice(0,2),query(LOCK_SESSION_SQL,[SESSION,OWNER,DIGEST],[{id:'other_session'}]),query('ROLLBACK',[])],500,'INTERNAL_ERROR'],
])test('PUT identity '+name+' rolls back before any data read',async t=>{
  const f=setup(t,{script});envelope(await put(f.app),status,code);rolledBack(f);
  assert(!f.events.includes(LATEST_SQL));assert(!f.events.includes(INSERT_SQL));
});
for(const [name,rows,status,code] of [
  ['session disappears',[],401,'AUTH_REQUIRED'],
  ['session revoked',[pgSession({revokedAt:new Date(NOW-1)})],401,'AUTH_REQUIRED'],
  ['session expiry',[pgSession({expiresAt:new Date(NOW)})],401,'AUTH_REQUIRED'],
  ['owner disabled',[pgSession({ownerDisabledAt:new Date(NOW-1)})],401,'AUTH_REQUIRED'],
  ['session replaced',[pgSession({id:'other_session'})],500,'INTERNAL_ERROR'],
  ['owner switched',[pgSession({ownerId:'other_owner',ownerUserId:'other_owner'})],500,'INTERNAL_ERROR'],
  ['malformed driver date',[pgSession({expiresAt:'not-a-driver-Date'})],500,'INTERNAL_ERROR'],
])test('PUT transaction revalidates '+name+' after lock',async t=>{
  const f=setup(t,{script:[...entry(),query(SESSION_SQL,[DIGEST],rows),query('ROLLBACK',[])]});
  envelope(await put(f.app),status,code);rolledBack(f);assert(!f.events.includes(INSERT_SQL));
});

test('PUT samples expiry again after latest-consent SELECT',async t=>{
  let samples=0;const expiresAt=NOW+10;
  const f=setup(t,{clock:()=>++samples<3?NOW:expiresAt,script:[...entry(),sessionQuery({expiresAt:new Date(expiresAt)}),latestQuery(),sessionQuery({expiresAt:new Date(expiresAt)}),query('ROLLBACK',[])]});
  envelope(await put(f.app),401,'AUTH_REQUIRED');rolledBack(f);assert.equal(samples,3);assert(!f.events.includes(INSERT_SQL));
});
for(const [name,lastSession,clock] of [
  ['expiry while INSERT is pending',pgSession({expiresAt:new Date(NOW+10)}),(()=>{let calls=0;return ()=>++calls<4?NOW:NOW+10;})()],
  ['revocation while INSERT is pending',pgSession({revokedAt:new Date(NOW)}),()=>NOW],
  ['disappearance while INSERT is pending',null,()=>NOW],
])test('PUT final authentication detects '+name+' before COMMIT',async t=>{
  const f=setup(t,{clock,script:[...beforeInsert(),insertQuery(change()),query(SESSION_SQL,[DIGEST],lastSession?[lastSession]:[]),query('ROLLBACK',[])]});
  envelope(await put(f.app),401,'AUTH_REQUIRED');rolledBack(f);
  assert.equal(f.events.filter(value=>value===INSERT_SQL).length,1);
});

test('PUT refuses a backwards completion clock after INSERT',async t=>{
  let calls=0;const f=setup(t,{clock:()=>++calls<4?NOW:NOW-1,script:[...beforeInsert(),insertQuery(change()),sessionQuery(),query('ROLLBACK',[])]});
  envelope(await put(f.app),500,'INTERNAL_ERROR');rolledBack(f);
});
for(const [name,rows] of [
  ['cross owner latest row',[pgConsent({ownerId:'other_owner'})]],
  ['duplicate purpose latest rows',[pgConsent(),pgConsent({id:'duplicate_cloud_1'})]],
  ['numeric rather than BIGINT-text sequence',[pgConsent({sequence:1})]],
])test('PUT rejects corrupt SQL consent result: '+name,async t=>{
  const f=setup(t,{script:[...entry(),sessionQuery(),latestQuery(rows),query('ROLLBACK',[])]});
  envelope(await put(f.app),500,'INTERNAL_ERROR');rolledBack(f);assert(!f.events.includes(INSERT_SQL));
});

for(const [name,script,pgOptions,releaseCount] of [
  ['connect',[],{connectError:privateFailure()},0],
  ['BEGIN',[{...query(BEGIN,[]),error:privateFailure()}],{},1],
  ['latest SELECT',[...entry(),sessionQuery(),{...latestQuery(),error:privateFailure()},query('ROLLBACK',[])],{},1],
  ['INSERT',[...beforeInsert(),{...insertQuery(change()),error:privateFailure()},query('ROLLBACK',[])],{},1],
  ['COMMIT',[...beforeInsert(),insertQuery(change()),sessionQuery(),{...query('COMMIT',[]),error:privateFailure()},query('ROLLBACK',[])],{},1],
  ['ROLLBACK',[...beforeInsert([pgConsent()]),{...query('ROLLBACK',[]),error:privateFailure()}],{},1],
  ['release after COMMIT',successScript(),{releaseError:privateFailure()},1],
])test('PUT internal '+name+' error is fixed and redacted without a retry',async t=>{
  const f=setup(t,{script,...pgOptions});envelope(await put(f.app),500,'INTERNAL_ERROR');f.done({releaseCount});
  assert.equal(f.connects,1);assert(f.events.filter(value=>value==='COMMIT').length<=1);
  assert(f.events.filter(value=>value===INSERT_SQL).length<=1);assert(f.events.filter(value=>value==='ROLLBACK').length<=1);
  if(name==='COMMIT')assert.deepEqual(f.events.slice(-3),['COMMIT','ROLLBACK','release']);
  if(name==='ROLLBACK'){
    assert.equal(f.releases[0].args.length,1);assert.equal(f.releases[0].args[0].code,'INTERNAL_ERROR');
    assert(!f.releases[0].args[0].message.includes(LEAK));
  }
});

test('PUT pretransaction session-reader exception uses the fixed 500',async t=>{
  const f=setup(t,{lookup:async()=>{throw privateFailure();}});
  envelope(await put(f.app),500,'INTERNAL_ERROR');idle(f);assert.deepEqual(f.identities,[DIGEST]);
});

test('PUT creates a fresh requestId and ignores caller request correlation on success and failure',async t=>{
  const f=setup(t,{script:successScript()});
  const success=await put(f.app,change(),{headers:{...AUTH,'x-request-id':'caller-controlled-request'}});
  envelope(success,200);
  const failure=await put(f.app,change({granted:'true'}),{headers:{...AUTH,'x-request-id':'caller-controlled-request'}});
  envelope(failure,422,'INPUT_INVALID');
  assert.notEqual(success.json().requestId,failure.json().requestId);
  assert.notEqual(success.json().requestId,'caller-controlled-request');assert.notEqual(failure.json().requestId,'caller-controlled-request');f.done();
});

test('PUT stays 404 by default even with an explicit GET reader',async t=>{
  const reads=[];const f=setup(t,{enabled:false,consentReader:{async findLatestForOwner(owner){reads.push(owner);return [];}}});
  envelope(await put(f.app),404,'RESOURCE_NOT_FOUND');idle(f);assert.deepEqual(reads,[]);assert.deepEqual(f.identities,[]);
});

test('explicit PUT composition alone does not enable GET',async t=>{
  const f=setup(t);envelope(await f.app.inject({method:'GET',url:PATH,headers:AUTH}),404,'RESOURCE_NOT_FOUND');idle(f);
});

test('explicit PUT preserves GET independent defaults and existing session revalidation',async t=>{
  const reads=[];const f=setup(t,{script:successScript(),consentReader:{async findLatestForOwner(owner){reads.push(owner);return [];}}});
  const result=envelope(await f.app.inject({method:'GET',url:PATH,headers:AUTH}),200);
  assert.deepEqual(result,{consents:[{scope:'cloud-save',granted:false,status:'not-granted',sequence:null,expiresAt:null},{scope:'ai-analysis',granted:false,status:'not-granted',sequence:null,expiresAt:null}]});
  assert.deepEqual(reads,[OWNER]);assert.deepEqual(f.identities,[DIGEST,DIGEST]);assert.equal(f.connects,0);
  assert.deepEqual(envelope(await put(f.app),200),view('cloud-save',true,1));
  assert.deepEqual(reads,[OWNER]);assert.deepEqual(f.identities,[DIGEST,DIGEST,DIGEST]);f.done();
});

test('invalid explicit transaction adapters fail application composition',()=>{
  const sessionReader={async findByTokenDigest(){return null;}};
  for(const consentTransactions of [null,false,{},[],{withTransaction:null},{withTransaction:1}]) {
    assert.throws(()=>createApplication({sessionReader,consentTransactions}),/Explicit server consent transaction/i);
  }
});
