import test from 'node:test';
import assert from 'node:assert/strict';
import {createApplication} from '../src/app.ts';
import {createPostgresApplication} from '../src/bootstrap.ts';
import {createDatabaseResources} from '../src/database/client.ts';
import {revokeCurrentSession} from '../src/modules/auth/revocation-service.ts';
import {digestSessionToken} from '../src/modules/auth/session-token.ts';
import {DomainError} from '../src/core/errors.ts';

// Real Fastify/routes/service/pg adapters; only query results are explicit synthetic fixtures.
const NOW=1800000000000,OWNER='owner_logout_a',SESSION='session_logout_a';
const TOKEN=Buffer.alloc(32,37).toString('base64url'),DIGEST=digestSessionToken(TOKEN),PATH='/api/v1/auth/session';
const AUTH={authorization:'Bearer '+TOKEN},ACTOR={kind:'authenticated',userId:OWNER,sessionId:SESSION};
const PASSWORD='synthetic-qa-password-only',SECRET='synthetic-private-driver-detail';
const config=()=>({host:'127.0.0.1',port:55432,database:'echozone_phase5_qa',user:'echozone_qa',password:PASSWORD});
const stored=(patch={})=>({id:SESSION,ownerId:OWNER,tokenDigest:DIGEST,createdAt:NOW-1000,expiresAt:NOW+1000,revokedAt:null,owner:{id:OWNER,disabledAt:null},...patch});
const pg=(patch={})=>({id:SESSION,ownerId:OWNER,tokenDigest:DIGEST,createdAt:new Date(NOW-1000),expiresAt:new Date(NOW+1000),revokedAt:null,ownerUserId:OWNER,ownerDisabledAt:null,...patch});
const code=expected=>error=>error instanceof DomainError&&error.code===expected;
function fixture({sessions=[pg()],result,error}={}){
 const reads=[],writes=[],events=[];let listener,ends=0;
 const pool={
  async query(text,values){
   assert.equal(this,pool);assert(Array.isArray(values));assert(values.every(v=>typeof v==='string'));
   if(text.includes('FROM auth_sessions s')){reads.push([...values]);assert.deepEqual(values,[DIGEST]);assert(reads.length<=sessions.length,'finite read fixture exhausted');const row=sessions[reads.length-1];return{rows:row?[row]:[]};}
   assert.match(text,/^UPDATE auth_sessions AS s/);writes.push([...values]);assert.equal(writes.length,1,'never retry');
   assert.deepEqual(values.slice(0,3),[SESSION,OWNER,DIGEST]);assert(!values.includes(TOKEN));
   if(error)throw error;
   return result===undefined?{rows:[{id:SESSION,ownerId:OWNER,tokenDigest:DIGEST,revokedAt:new Date(values[3])}]}:result;
  },
  async connect(){throw new Error('No transaction or connection acquisition expected.');},
  on(event,callback){assert.equal(this,pool);assert.equal(event,'error');listener=callback;},
  async end(){assert.equal(this,pool);ends++;events.push('end');},
 };
 return{pool,reads,writes,events,idle(error){listener(error);},get ends(){return ends;}};
}
async function setup(t,options={}){
 const f=fixture(options);const app=await createPostgresApplication(config(),{poolFactory:()=>f.pool,clock:options.clock??(()=>NOW)});
 t.after(()=>app.close());assert.deepEqual(f.reads,[]);assert.deepEqual(f.writes,[]);
 return Object.assign(f,{app});
}
const del=(app,options={})=>app.inject({method:'DELETE',url:PATH,headers:AUTH,...options});
function response(r,status,errorCode){
 assert.equal(r.statusCode,status,r.body);const b=r.json();assert.deepEqual(Object.keys(b).sort(),['data','error','requestId','success']);
 assert.match(b.requestId,/^req_[a-f0-9-]{36}$/);assert.equal(r.headers['x-request-id'],b.requestId);
 assert.equal(r.headers['cache-control'],'no-store');assert.equal(r.headers.pragma,'no-cache');assert.equal(r.headers['x-content-type-options'],'nosniff');
 for(const secret of [TOKEN,DIGEST,OWNER,SESSION,PASSWORD,SECRET,'auth_sessions'])assert(!r.body.includes(secret));
 if(errorCode){assert.equal(b.success,false);assert.equal(b.data,null);assert.deepEqual(Object.keys(b.error).sort(),['code','message']);assert.equal(b.error.code,errorCode);}
 else{assert.equal(b.success,true);assert.equal(b.error,null);}return b.data;
}

test('DELETE real Postgres composition binds current identity and returns only revoked',async t=>{
 const f=await setup(t);assert.deepEqual(response(await del(f.app),200),{revoked:true});
 assert.deepEqual(f.reads,[[DIGEST]]);assert.deepEqual(f.writes,[[SESSION,OWNER,DIGEST,new Date(NOW).toISOString()]]);assert.equal(f.app.server.listening,false);
});
test('following GET uses a fresh explicit revoked-session result and fails authentication',async t=>{
 const row=pg(),copy=structuredClone(row),f=await setup(t,{sessions:[row,pg({revokedAt:new Date(NOW)})]});
 response(await del(f.app),200);response(await f.app.inject({method:'GET',url:PATH,headers:AUTH}),401,'AUTH_REQUIRED');
 assert.equal(f.reads.length,2);assert.equal(f.writes.length,1);assert.deepEqual(row,copy);
});
test('DELETE samples the clock again immediately before the write',async t=>{
 let calls=0;const f=await setup(t,{clock:()=>++calls===1?NOW:NOW+8});response(await del(f.app),200);
 assert.equal(calls,2);assert.equal(f.writes[0][3],new Date(NOW+8).toISOString());
});
test('no affected active identity returns 401 without retry',async t=>{const f=await setup(t,{result:{rows:[]}});response(await del(f.app),401,'AUTH_REQUIRED');assert.equal(f.writes.length,1);});
for(const [name,headers] of [
 ['missing',{}],['cookie',{cookie:'session='+TOKEN}],['lowercase',{authorization:'bearer '+TOKEN}],['double space',{authorization:'Bearer  '+TOKEN}],
 ['padded',{authorization:'Bearer '+TOKEN+'='}],['short',{authorization:'Bearer short'}],['noncanonical',{authorization:'Bearer '+TOKEN.slice(0,-1)+'B'}],
])test('DELETE rejects '+name+' authentication without a query',async t=>{const f=await setup(t);response(await del(f.app,{headers}),401,'AUTH_REQUIRED');assert.deepEqual(f.reads,[]);assert.deepEqual(f.writes,[]);});
for(const [name,row] of [
 ['missing',null],['expired',pg({expiresAt:new Date(NOW)})],['revoked',pg({revokedAt:new Date(NOW-1)})],['disabled owner',pg({ownerDisabledAt:new Date(NOW-1)})],['cross owner',pg({ownerUserId:'another_owner'})],
])test('DELETE rejects '+name+' stored identity before UPDATE',async t=>{const f=await setup(t,{sessions:[row]});response(await del(f.app),name==='cross owner'?500:401,name==='cross owner'?'INTERNAL_ERROR':'AUTH_REQUIRED');assert.deepEqual(f.writes,[]);});
for(const query of ['ownerId=other','sessionId=other','token=other','extra=1'])test('DELETE closed query rejects '+query,async t=>{const f=await setup(t);response(await del(f.app,{url:PATH+'?'+query}),422,'INPUT_INVALID');assert.deepEqual(f.reads,[]);assert.deepEqual(f.writes,[]);});
for(const payload of [{},{ownerId:OWNER,sessionId:SESSION},[],null,'text'])test('DELETE rejects supplied body '+JSON.stringify(payload),async t=>{
 const f=await setup(t);response(await del(f.app,{payload:JSON.stringify(payload),headers:{...AUTH,'content-type':'application/json'}}),422,'INPUT_INVALID');assert.deepEqual(f.reads,[]);assert.deepEqual(f.writes,[]);
});
for(const [name,payload,type,status,errorCode] of [
 ['malformed','{','application/json',400,'BAD_REQUEST'],['oversized',JSON.stringify('x'.repeat(17000)),'application/json',413,'PAYLOAD_TOO_LARGE'],['unsupported','<x/>','application/xml',415,'UNSUPPORTED_MEDIA_TYPE'],
])test('DELETE framework '+name+' preserves error envelope',async t=>{const f=await setup(t);response(await del(f.app,{payload,headers:{...AUTH,'content-type':type}}),status,errorCode);assert.deepEqual(f.writes,[]);});
test('DELETE driver errors are redacted and never retried',async t=>{const f=await setup(t,{error:new Error(SECRET+' '+TOKEN+' '+DIGEST)});response(await del(f.app),500,'INTERNAL_ERROR');assert.equal(f.writes.length,1);});
test('DELETE invalid UPDATE result is fixed internal error',async t=>{const f=await setup(t,{result:{rows:[{id:SESSION,ownerId:'other',tokenDigest:DIGEST,revokedAt:new Date(NOW)}]}});response(await del(f.app),500,'INTERNAL_ERROR');});
test('DELETE remains absent without explicit server revoker',async t=>{const app=createApplication({sessionReader:{async findByTokenDigest(){throw new Error('must not read');}}});t.after(()=>app.close());response(await del(app),404,'RESOURCE_NOT_FOUND');});
test('application rejects invalid explicit revoker capabilities',()=>{for(const sessionRevoker of [null,false,{},[],{revokeCurrent:1}])assert.throws(()=>createApplication({sessionReader:{async findByTokenDigest(){return null;}},sessionRevoker}),/Explicit server session revoker/);});
test('resource close blocks revocation immediately and closes once',async()=>{
 const f=fixture(),r=createDatabaseResources(config(),()=>f.pool),first=r.close();assert.equal(first,r.close());
 await assert.rejects(()=>r.sessionRevoker.revokeCurrent(ACTOR,DIGEST,NOW),code('INTERNAL_ERROR'));await first;assert.equal(f.ends,1);assert.deepEqual(f.writes,[]);
});
test('idle driver error blocks revocation without exposing its payload',async()=>{
 const f=fixture(),r=createDatabaseResources(config(),()=>f.pool);f.idle(new Error(SECRET));
 await assert.rejects(()=>r.sessionRevoker.revokeCurrent(ACTOR,DIGEST,NOW),code('INTERNAL_ERROR'));assert.deepEqual(f.writes,[]);await r.close();
});
for(const bad of [NaN,Infinity,0.5,8640000000000001])test('service rejects invalid clock '+String(bad)+' before revoke',async()=>{let calls=0;await assert.rejects(()=>revokeCurrentSession(ACTOR,TOKEN,{async revokeCurrent(){calls++;return true;}},()=>bad),code('INTERNAL_ERROR'));assert.equal(calls,0);});
for(const result of [undefined,null,1,'true',{}])test('service rejects nonboolean adapter result '+String(result),async()=>{await assert.rejects(()=>revokeCurrentSession(ACTOR,TOKEN,{async revokeCurrent(){return result;}},()=>NOW),code('INTERNAL_ERROR'));});
test('service preserves driver error identity, freezes actor, and never sends raw token',async()=>{
 const primary=new Error(SECRET);let calls=0;
 await assert.rejects(()=>revokeCurrentSession(ACTOR,TOKEN,{async revokeCurrent(actor,digest,at){calls++;assert(Object.isFrozen(actor));assert.notEqual(actor,ACTOR);assert.deepEqual(actor,ACTOR);assert.equal(digest,DIGEST);assert.equal(at,NOW);throw primary;}},()=>NOW),e=>e===primary);
 assert.equal(calls,1);assert.equal(ACTOR.sessionId,SESSION);
});
test('service rejects absent principal and malformed token without writes',async()=>{
 let calls=0;const revoker={async revokeCurrent(){calls++;return true;}};
 await assert.rejects(()=>revokeCurrentSession(null,TOKEN,revoker),code('AUTH_REQUIRED'));
 await assert.rejects(()=>revokeCurrentSession(ACTOR,'bad',revoker),code('AUTH_REQUIRED'));assert.equal(calls,0);
});
