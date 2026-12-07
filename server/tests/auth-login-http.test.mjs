import test,{before} from 'node:test';
import assert from 'node:assert/strict';
import {createApplication} from '../src/app.ts';
import {createPostgresApplication} from '../src/bootstrap.ts';
import {createDatabaseResources} from '../src/database/client.ts';
import {hashPassword} from '../src/modules/auth/password.ts';
import {digestSessionToken} from '../src/modules/auth/session-token.ts';
const LIMIT={timeout:15000},USER='usr_login_fixture',NOW=Date.parse('2026-12-07T00:00:00Z');
const PASS='  synthetic\ud800password  ',PRIVATE='synthetic-private-query-detail',DBPASS='synthetic-qa-database-password';
const TOKEN=Buffer.alloc(32,21).toString('base64url');let HASH;
before(async()=>{HASH=await hashPassword(PASS);});
const config=()=>({host:'127.0.0.1',port:55432,database:'echozone_phase5_qa',user:'echozone_qa',password:DBPASS});
const policy=(clock=()=>0)=>({lifetimeMs:60000,admission:{maxConcurrent:2,maxAttempts:10,windowMs:1000,clock}});
const payload=()=>({userId:USER,password:PASS});
const issued=()=>({userId:USER,sessionId:'asn_login_fixture',token:TOKEN,expiresAt:new Date(NOW+60000).toISOString()});
const reader={async findByTokenDigest(){return null;}};
const deferred=()=>{let resolve;const promise=new Promise(r=>{resolve=r;});return {promise,resolve};};
function fixture(options={}){
 const state={factories:0,queries:[],ends:0,connects:0,sessions:[],listener:null};
 const pool={
  async query(text,values){
   state.queries.push({text,values:[...values]});if(options.queryError)throw options.queryError;
   if(text.startsWith('SELECT ')&&text.includes('password_hash')){
    if(options.readWait){options.readWait.entered.resolve();await options.readWait.release.promise;}
    return {rows:options.missing?[]:[{id:USER,passwordHash:HASH,disabledAt:options.disabled?new Date(NOW-1):null}]};
   }
   if(text.startsWith('INSERT INTO auth_sessions')){
    assert.equal(values.length,6);assert.equal(values[1],USER);assert.equal(values[5],HASH);
    assert.match(values[2],/^[a-f0-9]{64}$/);assert.notEqual(values[2],PASS);
    if(options.rejectAppend)return {rows:[]};
    const row={id:values[0],ownerId:values[1],tokenDigest:values[2],createdAt:new Date(values[3]),expiresAt:new Date(values[4]),revokedAt:null};
    state.sessions.push(row);return {rows:[{...row}]};
   }
   if(text.includes('FROM auth_sessions s'))return {rows:state.sessions.filter(row=>row.tokenDigest===values[0]).map(row=>({...row,ownerUserId:USER,ownerDisabledAt:null}))};
   throw new Error('Unexpected finite login fixture query');
  },
  async connect(){state.connects++;throw new Error('Login must not borrow a transaction client');},
  async end(){state.ends++;},
  on(event,listener){assert.equal(event,'error');state.listener=listener;return pool;},
 };
 state.poolFactory=value=>{state.factories++;assert.equal(value.password,DBPASS);return pool;};return state;
}
async function postgres(t,options={},login=policy(),clock=()=>NOW){
 const f=fixture(options),app=await createPostgresApplication(config(),{poolFactory:f.poolFactory,clock,...(login===undefined?{}:{sessionLogin:login})});
 t.after(()=>app.close());return {app,f};
}
function safe(response,success=false){
 const body=response.json();assert.equal(response.headers['cache-control'],'no-store');assert.equal(response.headers.pragma,'no-cache');assert.equal(response.headers['x-content-type-options'],'nosniff');assert.equal(response.headers['set-cookie'],undefined);
 assert.deepEqual(Object.keys(body).sort(),['data','error','requestId','success']);assert.match(body.requestId,/^req_/);
 for(const value of [PASS,HASH,PRIVATE,DBPASS])assert(!response.body.includes(value));
 assert.equal(body.success,success);if(!success){assert.equal(body.data,null);assert.deepEqual(Object.keys(body.error).sort(),['code','message']);}
 return body;
}
async function direct(t,issuer){const app=createApplication({sessionReader:reader,sessionIssuer:issuer});t.after(()=>app.close());await app.ready();return app;}

test('default application has no POST login and performs no credential lookup',LIMIT,async t=>{
 const app=createApplication({sessionReader:reader});t.after(()=>app.close());const response=await app.inject({method:'POST',url:'/api/v1/auth/session',payload:payload()});assert.equal(response.statusCode,404);safe(response);
});
test('default PostgreSQL composition keeps POST disabled and constructs without queries',LIMIT,async t=>{
 const f=fixture(),app=await createPostgresApplication(config(),{poolFactory:f.poolFactory,clock:()=>NOW});t.after(()=>app.close());assert.equal(f.factories,1);assert.deepEqual(f.queries,[]);
 const response=await app.inject({method:'POST',url:'/api/v1/auth/session',payload:payload()});assert.equal(response.statusCode,404);safe(response);assert.equal(f.queries.length,0);
});
test('explicit real composition issues a session and existing GET resolves its digest',LIMIT,async t=>{
 const {app,f}=await postgres(t);assert.equal(f.factories,1);assert.equal(f.queries.length,0);assert.equal(app.server.listening,false);
 const response=await app.inject({method:'POST',url:'/api/v1/auth/session',payload:payload()});assert.equal(response.statusCode,201);const body=safe(response,true);
 assert.deepEqual(Object.keys(body.data).sort(),['expiresAt','sessionId','token','userId']);assert.equal(body.data.userId,USER);assert.equal(body.data.expiresAt,new Date(NOW+60000).toISOString());assert.equal(f.sessions.length,1);
 assert.equal(f.sessions[0].tokenDigest,digestSessionToken(body.data.token));assert(!JSON.stringify(f.queries).includes(body.data.token));assert(!JSON.stringify(f.queries).includes(PASS));assert.equal(f.connects,0);
 const current=await app.inject({url:'/api/v1/auth/session',headers:{authorization:'Bearer '+body.data.token}});assert.equal(current.statusCode,200);assert.deepEqual(safe(current,true).data,{userId:USER,sessionId:body.data.sessionId});
 await app.close();assert.equal(f.ends,1);
});
for(const [name,options,password] of [['missing account',{missing:true},PASS],['disabled account',{disabled:true},PASS],['wrong password',{},'different-password'],['credential changed before append',{rejectAppend:true},PASS]]){
 test('uniform 401: '+name,LIMIT,async t=>{const {app,f}=await postgres(t,options);const response=await app.inject({method:'POST',url:'/api/v1/auth/session',payload:{userId:USER,password}});assert.equal(response.statusCode,401);assert.deepEqual(safe(response).error,{code:'AUTH_REQUIRED',message:'请先登录。'});assert.equal(f.sessions.length,0);assert.equal(f.queries.length,name==='credential changed before append'?2:1);});
}
test('shared failure budget returns 429 without a query then reopens at the exact window',LIMIT,async t=>{
 let at=0;const login=policy(()=>at);login.admission.maxAttempts=1;const {app,f}=await postgres(t,{missing:true},login);
 const send=()=>app.inject({method:'POST',url:'/api/v1/auth/session',payload:payload()});assert.equal((await send()).statusCode,401);const denied=await send();assert.equal(denied.statusCode,429);assert.equal(safe(denied).error.code,'AUTH_RATE_LIMITED');assert.equal(f.queries.length,1);
 at=1000;assert.equal((await send()).statusCode,401);assert.equal(f.queries.length,2);
});
test('shared concurrency budget rejects a second request while first credential lookup is held',LIMIT,async t=>{
 const readWait={entered:deferred(),release:deferred()};t.after(()=>readWait.release.resolve());const login=policy();login.admission.maxConcurrent=1;const {app,f}=await postgres(t,{readWait},login);
 const first=app.inject({method:'POST',url:'/api/v1/auth/session',payload:payload()});await readWait.entered.promise;
 try{const denied=await app.inject({method:'POST',url:'/api/v1/auth/session',payload:payload()});assert.equal(denied.statusCode,429);safe(denied);assert.equal(f.queries.length,1);}finally{readWait.release.resolve();}
 assert.equal((await first).statusCode,201);assert.equal(f.sessions.length,1);
});
test('query exception is fixed 500 with no automatic retry',LIMIT,async t=>{
 const {app,f}=await postgres(t,{queryError:new Error(PRIVATE)});const response=await app.inject({method:'POST',url:'/api/v1/auth/session',payload:payload()});assert.equal(response.statusCode,500);assert.equal(safe(response).error.code,'INTERNAL_ERROR');assert.equal(f.queries.length,1);assert.equal(f.sessions.length,0);
});
test('idle error gates the newly wired issuance repository before its first query',LIMIT,async t=>{
 const {app,f}=await postgres(t);f.listener(new Error(PRIVATE));const response=await app.inject({method:'POST',url:'/api/v1/auth/session',payload:payload()});assert.equal(response.statusCode,500);safe(response);assert.equal(f.queries.length,0);
});
test('new issuance capability obeys the existing close gate',LIMIT,async()=>{
 const f=fixture(),resources=createDatabaseResources(config(),f.poolFactory);await resources.close();await assert.rejects(resources.sessionIssuance.findCredentialByUserId(USER),error=>error.code==='INTERNAL_ERROR');assert.equal(f.queries.length,0);assert.equal(f.ends,1);
});

for(const [name,value] of [['null',null],['array',[]],['missing password',{userId:USER}],['missing ID',{password:PASS}],['numeric password',{userId:USER,password:12345678}],['short password',{userId:USER,password:'1234567'}],['long password',{userId:USER,password:'x'.repeat(1025)}],['numeric ID',{userId:3,password:PASS}],['empty ID',{userId:'',password:PASS}],['ID newline',{userId:USER+'\n',password:PASS}],['ID punctuation',{userId:'usr.fixture',password:PASS}],['extra privilege',{...payload(),role:'admin'}],['username contract',{username:USER,password:PASS}]]){
 test('HTTP rejects before issuer: '+name,LIMIT,async t=>{let calls=0;const app=await direct(t,{async issue(){calls++;return issued();}});const response=await app.inject({method:'POST',url:'/api/v1/auth/session',payload:JSON.stringify(value),headers:{'content-type':'application/json'}});assert.equal(response.statusCode,422);assert.equal(safe(response).error.code,'INPUT_INVALID');assert.equal(calls,0);});
}
for(const [name,url,headers] of [['closed query','/api/v1/auth/session?owner=other',{}],['ambiguous bearer','/api/v1/auth/session',{authorization:'Bearer '+TOKEN}]]){
 test('reject '+name+' before issuer',LIMIT,async t=>{let calls=0;const app=await direct(t,{async issue(){calls++;return issued();}});const response=await app.inject({method:'POST',url,payload:payload(),headers});assert.equal(response.statusCode,422);safe(response);assert.equal(calls,0);});
}
for(const [name,body,headers,status] of [['malformed JSON','{"password":',{'content-type':'application/json'},400],['empty JSON','',{'content-type':'application/json'},400],['media type','plain-text',{'content-type':'application/octet-stream'},415],['body limit','x'.repeat(17000),{'content-type':'application/json'},413]]){
 test('framework envelope: '+name,LIMIT,async t=>{let calls=0;const app=await direct(t,{async issue(){calls++;return issued();}});const response=await app.inject({method:'POST',url:'/api/v1/auth/session',payload:body,headers});assert.equal(response.statusCode,status);safe(response);assert.equal(calls,0);});
}
test('HTTP keeps UTF16 password limits rather than JSON Schema code-point limits',LIMIT,async t=>{
 const passwords=['😀'.repeat(4),'x'.repeat(1024),'  abcdef  '];const seen=[];const app=await direct(t,{async issue(userId,password){seen.push(password);return issued();}});
 for(const password of passwords){const response=await app.inject({method:'POST',url:'/api/v1/auth/session',payload:{userId:USER,password}});assert.equal(response.statusCode,201);safe(response,true);}assert.deepEqual(seen,passwords);
});
for(const [name,change] of [['mismatched ID',x=>({...x,userId:'usr_other'})],['bad token',x=>({...x,token:'private-token'})],['missing session',x=>{delete x.sessionId;return x;}],['private extra',x=>({...x,passwordHash:PRIVATE})],['noncanonical expiry',x=>({...x,expiresAt:'2026-12-07'})],['invalid expiry',x=>({...x,expiresAt:'not-a-date'})],['array',()=>[]],['null',()=>null]]){
 test('bad issuer result stays fixed 500: '+name,LIMIT,async t=>{const app=await direct(t,{async issue(){return change(issued());}});const response=await app.inject({method:'POST',url:'/api/v1/auth/session',payload:payload()});assert.equal(response.statusCode,500);assert.equal(safe(response).error.code,'INTERNAL_ERROR');});
}
test('result getters are rejected without executing them',LIMIT,async t=>{
 let calls=0;const result=issued();Object.defineProperty(result,'token',{get(){calls++;throw new Error(PRIVATE);}});const app=await direct(t,{async issue(){return result;}});const response=await app.inject({method:'POST',url:'/api/v1/auth/session',payload:payload()});assert.equal(response.statusCode,500);safe(response);assert.equal(calls,0);
});
test('captured issuer ignores a function call getter and later call replacement',LIMIT,async t=>{
 let gets=0,calls=0;const issuer={issue:async function(userId,password){assert.equal(this,issuer);assert.equal(userId,USER);assert.equal(password,PASS);calls++;return issued();}};
 Object.defineProperty(issuer.issue,'call',{configurable:true,get(){gets++;throw new Error(PRIVATE);}});const app=await direct(t,issuer);
 const send=()=>app.inject({method:'POST',url:'/api/v1/auth/session',payload:payload()});const first=await send();assert.equal(first.statusCode,201);safe(first,true);assert.equal(gets,0);
 Object.defineProperty(issuer.issue,'call',{value:()=>{throw new Error(PRIVATE);}});const second=await send();assert.equal(second.statusCode,201);safe(second,true);assert.equal(gets,0);assert.equal(calls,2);
});
test('issuer callback is captured once with its original receiver',LIMIT,async t=>{
 const issuer={marker:true,async issue(){assert.equal(this,issuer);assert.equal(this.marker,true);return issued();}};const app=await direct(t,issuer);issuer.issue=async()=>{throw new Error(PRIVATE);};const response=await app.inject({method:'POST',url:'/api/v1/auth/session',payload:payload()});assert.equal(response.statusCode,201);safe(response,true);
});
for(const [name,login] of [['zero lifetime',{lifetimeMs:0,admission:policy().admission}],['missing admission',{lifetimeMs:1000}],['null',null],['unexpected key',{...policy(),verify:()=>true}]]){
 test('invalid opt-in configuration closes created resources once: '+name,LIMIT,async()=>{const f=fixture();await assert.rejects(createPostgresApplication(config(),{poolFactory:f.poolFactory,sessionLogin:login}),TypeError);assert.equal(f.factories,1);assert.equal(f.ends,1);assert.equal(f.queries.length,0);});
}
