import nativeTest from 'node:test';
const test=(name,body)=>nativeTest(name,{timeout:10000},body);
import assert from 'node:assert/strict';
import {createAuthAdmissionGate} from '../src/modules/auth/admission.ts';
import {issueAuthSession} from '../src/modules/auth/issuance-service.ts';
import {createPgSessionIssuanceRepository} from '../src/modules/auth/issuance-repository.ts';
import {hashPassword} from '../src/modules/auth/password.ts';
import {digestSessionToken} from '../src/modules/auth/session-token.ts';
import {DomainError,errorEnvelope,successEnvelope} from '../src/core/errors.ts';
import {createApplication} from '../src/app.ts';

const USER='user_admission',PASS=' synthetic unchanged password ',NOW=1700000000000;
const limited=e=>e instanceof DomainError&&e.code==='AUTH_RATE_LIMITED'&&e.status===429;
const auth=e=>e instanceof DomainError&&e.code==='AUTH_REQUIRED';
function deferred(){let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});return {promise,resolve,reject};}
function finiteIssue(overrides={}){
 const state={reads:0,writes:0};
 const repo={async findCredentialByUserId(id){state.reads++;assert.equal(id,USER);return {id:USER,passwordHash:'synthetic-hash',disabledAt:null};},async appendIfCredentialMatches(row,hash){state.writes++;assert.equal(row.ownerId,USER);assert.equal(hash,'synthetic-hash');return true;}};
 const options={lifetimeMs:1000,clock:()=>NOW,verify:async password=>password===PASS,...overrides};
 return {state,repo,options,issue:()=>issueAuthSession(USER,PASS,repo,options)};
}

test('shared gate composes real issuance, repository, password and token implementations with finite SQL replies',async()=>{
 const encoded=await hashPassword(PASS),queries=[];
 const repo=createPgSessionIssuanceRepository({async query(sql,values){queries.push({sql,values});if(queries.length===1){assert.match(sql,/SELECT[\s\S]*FROM users/);assert.deepEqual(values,[USER]);return {rows:[{id:USER,passwordHash:encoded,disabledAt:null}]};}assert.equal(queries.length,2);assert.match(sql,/INSERT INTO auth_sessions/);assert.equal(values.length,6);assert.equal(values[1],USER);assert.equal(values[5],encoded);return {rows:[{id:values[0],ownerId:values[1],tokenDigest:values[2],createdAt:new Date(values[3]),expiresAt:new Date(values[4]),revokedAt:null}]};}});
 const gate=createAuthAdmissionGate({maxConcurrent:1,maxAttempts:1,windowMs:1000,clock:()=>0});
 const result=await gate.run(()=>issueAuthSession(USER,PASS,repo,{lifetimeMs:1000,clock:()=>NOW}));
 assert.equal(result.userId,USER);assert.equal(result.expiresAt,new Date(NOW+1000).toISOString());assert(Object.isFrozen(result));assert.equal(queries[1].values[2],digestSessionToken(result.token));assert(!JSON.stringify(queries).includes(PASS));assert(!JSON.stringify(queries).includes(result.token));
 await assert.rejects(gate.run(()=>issueAuthSession(USER,PASS,repo,{lifetimeMs:1000})),limited);assert.equal(queries.length,2);
});

test('capacity denial stops issuance before credential lookup and does not enqueue later work',async()=>{
 const entered=deferred(),held=deferred();let verifyCalls=0;
 const f=finiteIssue({verify:async()=>{verifyCalls++;entered.resolve();return held.promise;}});
 const gate=createAuthAdmissionGate({maxConcurrent:1,maxAttempts:3,windowMs:100,clock:()=>0});
 const first=gate.run(f.issue);await entered.promise;
 try {await assert.rejects(gate.run(f.issue),limited);assert.equal(f.state.reads,1);assert.equal(verifyCalls,1);assert.equal(f.state.writes,0);} finally {held.resolve(true);}
 await first;await Promise.resolve();assert.equal(f.state.reads,1);assert.equal(f.state.writes,1);
 const next=await gate.run(f.issue);assert.equal(next.userId,USER);assert.equal(f.state.reads,2);
});

test('failed credentials consume window admission while releasing concurrent capacity',async()=>{
 let at=0;const gate=createAuthAdmissionGate({maxConcurrent:1,maxAttempts:1,windowMs:10,clock:()=>at});
 const f=finiteIssue({verify:async()=>false});await assert.rejects(gate.run(f.issue),auth);
 assert.equal(f.state.reads,1);assert.equal(f.state.writes,0);f.options.verify=async()=>true;
 await assert.rejects(gate.run(f.issue),limited);assert.equal(f.state.reads,1);
 at=10;assert.equal((await gate.run(f.issue)).userId,USER);assert.equal(f.state.writes,1);
});

test('repository failure identity survives admission cleanup and fixed error serialization',async()=>{
 const gate=createAuthAdmissionGate({maxConcurrent:1,maxAttempts:2,windowMs:100,clock:()=>0});
 const marker=new Error('SYNTHETIC_PRIVATE_PASSWORD_AND_SQL');let reads=0;
 await assert.rejects(gate.run(()=>issueAuthSession(USER,PASS,{async findCredentialByUserId(){reads++;throw marker;},async appendIfCredentialMatches(){assert.fail('must not append');}},{lifetimeMs:1000})),e=>e===marker);
 assert.equal(reads,1);const projected=errorEnvelope(marker,'req_admission');assert.equal(projected.status,500);assert(!JSON.stringify(projected).includes(marker.message));
 assert.equal((await gate.run(finiteIssue().issue)).userId,USER);
});

function makeHttp(t,gate,operation){const app=createApplication({sessionReader:{async findByTokenDigest(){return null;}}});app.get('/qa/auth-admission',async request=>successEnvelope(await gate.run(operation),request.id));t.after(()=>app.close());return app;}
function projected(response,status,code){assert.equal(response.statusCode,status);const body=response.json();assert.deepEqual(Object.keys(body).sort(),['data','error','requestId','success']);assert.match(body.requestId,/^req_[a-f0-9-]{36}$/);assert.equal(response.headers['x-request-id'],body.requestId);assert.equal(response.headers['cache-control'],'no-store');assert.equal(response.headers.pragma,'no-cache');assert.equal(response.headers['x-content-type-options'],'nosniff');assert.equal(body.success,false);assert.equal(body.data,null);assert.equal(body.error.code,code);assert(!response.body.includes(PASS));assert(!response.body.includes('SYNTHETIC_PRIVATE'));return body;}

test('real Fastify projects shared-gate capacity to fixed429 with private headers on test-only route',async t=>{
 const entered=deferred(),held=deferred();let calls=0;
 const gate=createAuthAdmissionGate({maxConcurrent:1,maxAttempts:3,windowMs:100,clock:()=>0});
 const app=makeHttp(t,gate,async()=>{calls++;entered.resolve();await held.promise;return {ok:true};});
 t.after(()=>held.resolve());
 const first=app.inject({method:'GET',url:'/qa/auth-admission'}).then(response=>response);await entered.promise;
 try {const denied=await app.inject({method:'GET',url:'/qa/auth-admission',headers:{'x-request-id':'client_supplied'}});const body=projected(denied,429,'AUTH_RATE_LIMITED');assert.equal(body.error.message,'认证请求暂时繁忙，请稍后再试。');assert.notEqual(body.requestId,'client_supplied');assert.equal(calls,1);} finally {held.resolve();}
 assert.equal((await first).statusCode,200);assert.equal((await app.inject({method:'GET',url:'/qa/auth-admission'})).statusCode,200);assert.equal(calls,2);
});

test('real Fastify projects window exhaustion and admits again at exact next window',async t=>{
 let at=0,calls=0;const gate=createAuthAdmissionGate({maxConcurrent:1,maxAttempts:1,windowMs:10,clock:()=>at});const app=makeHttp(t,gate,()=>{calls++;return {ok:true};});
 assert.equal((await app.inject({url:'/qa/auth-admission'})).statusCode,200);projected(await app.inject({url:'/qa/auth-admission'}),429,'AUTH_RATE_LIMITED');assert.equal(calls,1);at=10;assert.equal((await app.inject({url:'/qa/auth-admission'})).statusCode,200);assert.equal(calls,2);
});

test('real Fastify preserves redaction after admitted failure, with no capacity leak',async t=>{
 let calls=0;const gate=createAuthAdmissionGate({maxConcurrent:1,maxAttempts:2,windowMs:100,clock:()=>0});const app=makeHttp(t,gate,()=>{calls++;if(calls===1)throw new Error('SYNTHETIC_PRIVATE_TOKEN');return {ok:true};});
 projected(await app.inject({url:'/qa/auth-admission'}),500,'INTERNAL_ERROR');assert.equal((await app.inject({url:'/qa/auth-admission'})).statusCode,200);projected(await app.inject({url:'/qa/auth-admission'}),429,'AUTH_RATE_LIMITED');assert.equal(calls,2);
});

test('default application still has no public login route or ambient admission policy',async t=>{
 const app=createApplication({sessionReader:{async findByTokenDigest(){return null;}}});t.after(()=>app.close());projected(await app.inject({method:'POST',url:'/api/v1/auth/login',payload:{userId:USER,password:PASS}}),404,'RESOURCE_NOT_FOUND');
});
