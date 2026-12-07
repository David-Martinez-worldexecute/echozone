import test from 'node:test';
import assert from 'node:assert/strict';
import {createPostgresApplication} from '../src/bootstrap.ts';
import {digestSessionToken} from '../src/modules/auth/session-token.ts';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
const TOKEN=Buffer.alloc(32,9).toString('base64url'),DIGEST=digestSessionToken(TOKEN),NOW=Date.parse('2026-12-06T00:00:00Z');
const OWNER='usr_fixture',SESSION='ses_fixture',PASSWORD='fixture-only-password-for-local-qa';
const config=()=>({host:'127.0.0.1',port:55432,database:'echozone_phase5_qa',user:'echozone_qa',password:PASSWORD});
const row=()=>({id:SESSION,ownerId:OWNER,tokenDigest:DIGEST,createdAt:new Date(NOW-1000),expiresAt:new Date(NOW+60000),revokedAt:null,ownerUserId:OWNER,ownerDisabledAt:null});
// Explicit finite SQL responses for composition tests; no database or persistence backend.
function fixture({queryError,closeError,idleErrorOnRegister=false}={}) {
 const state={factories:0,queries:[],connects:0,releases:[],ends:0,options:null,listener:null};
 async function query(text,values) {
  state.queries.push({text,values});if(queryError)throw queryError;
  if(text.includes('FROM auth_sessions s')){assert.deepEqual(values,[DIGEST]);return {rows:[row()]};}
  if(text.includes('DISTINCT ON')){assert.deepEqual(values,[OWNER]);return {rows:[]};}
  if(text==='BEGIN ISOLATION LEVEL READ COMMITTED'||text==='COMMIT'||text==='ROLLBACK')return {rows:[]};
  if(text==='SELECT id FROM users WHERE id=$1 FOR UPDATE'){assert.deepEqual(values,[OWNER]);return {rows:[{id:OWNER}]};}
  if(text==='SELECT id FROM auth_sessions WHERE id=$1 AND owner_id=$2 AND token_digest=$3 FOR UPDATE'){assert.deepEqual(values,[SESSION,OWNER,DIGEST]);return {rows:[{id:SESSION}]};}
  if(text.startsWith('INSERT INTO consent_records ')){assert.equal(values[1],OWNER);assert.equal(values[2],'1');assert.equal(values[3],'cloud-save');assert.equal(values[4],'true');return {rows:[{id:values[0]}]};}
  throw new Error('Unexpected finite fixture query');
 }
 const pool={query,async connect(){state.connects++;return {query,release(error){state.releases.push(error);}};},async end(){state.ends++;if(closeError)throw closeError;},on(event,listener){assert.equal(event,'error');state.listener=listener;if(idleErrorOnRegister)listener(new Error('synthetic idle'));return pool;}};
 state.poolFactory=options=>{state.factories++;state.options=options;return pool;};return state;
}
const headers={authorization:'Bearer '+TOKEN};
function safe(response){const body=response.json();for(const secret of [TOKEN,DIGEST,PASSWORD,'private SQL fixture'])assert.ok(!response.body.includes(secret));assert.equal(response.headers['cache-control'],'no-store');assert.equal(response.headers['pragma'],'no-cache');assert.equal(response.headers['x-content-type-options'],'nosniff');assert.match(body.requestId,/^req_/);return body;}
test('default real pg construction and Fastify.ready health open no connection',async()=>{
 const app=await createPostgresApplication(config());try{const response=await app.inject({url:'/api/v1/health'});assert.equal(response.statusCode,200);assert.deepEqual(safe(response).data,{liveness:'ok',database:'not-checked'});assert.equal(app.server.listening,false);}finally{await app.close();}
});
test('composition ready creates one pool but performs no query',async()=>{const f=fixture(),app=await createPostgresApplication(config(),{poolFactory:f.poolFactory,clock:()=>NOW});try{assert.equal(f.factories,1);assert.equal(f.queries.length,0);assert.equal(f.connects,0);assert.equal(f.options.password,PASSWORD);assert.equal(app.server.listening,false);}finally{await app.close();}assert.equal(f.ends,1);});
test('session route uses same configured pool with digest only',async()=>{const f=fixture(),app=await createPostgresApplication(config(),{poolFactory:f.poolFactory,clock:()=>NOW});try{const response=await app.inject({url:'/api/v1/auth/session',headers});assert.equal(response.statusCode,200);assert.deepEqual(safe(response).data,{userId:OWNER,sessionId:SESSION});assert.equal(f.factories,1);assert.equal(f.queries.length,1);assert.equal(f.connects,0);}finally{await app.close();}assert.equal(f.ends,1);});
test('consent GET composed with same pool defaults two independent purposes to denied',async()=>{const f=fixture(),app=await createPostgresApplication(config(),{poolFactory:f.poolFactory,clock:()=>NOW});try{const response=await app.inject({url:'/api/v1/consent',headers});assert.equal(response.statusCode,200);const consents=safe(response).data.consents;assert.deepEqual(consents.map(v=>[v.scope,v.granted]),[['cloud-save',false],['ai-analysis',false]]);assert.equal(f.factories,1);assert.equal(f.connects,0);assert.equal(f.queries.filter(v=>v.text.includes('FROM auth_sessions s')).length,2);}finally{await app.close();}});
test('consent PUT uses composed transaction and one leased client',async()=>{const f=fixture(),app=await createPostgresApplication(config(),{poolFactory:f.poolFactory,clock:()=>NOW});try{const response=await app.inject({method:'PUT',url:'/api/v1/consent',headers,payload:{scope:'cloud-save',granted:true,expectedSequence:0}});assert.equal(response.statusCode,200,response.body);const value=safe(response).data;assert.equal(value.scope,'cloud-save');assert.equal(value.granted,true);assert.equal(value.sequence,1);assert.equal(f.connects,1);assert.equal(f.releases.length,1);assert.equal(f.queries.filter(q=>q.text==='COMMIT').length,1);assert.equal(f.queries.filter(q=>q.text.startsWith('INSERT')).length,1);assert.equal(f.factories,1);}finally{await app.close();}assert.equal(f.ends,1);});
for(const [method,url,payload,status] of [['GET','/api/v1/consent',undefined,401],['PUT','/api/v1/consent',{scope:'cloud-save',granted:true,expectedSequence:0},401],['PUT','/api/v1/consent',{scope:'cloud-save',granted:'true',expectedSequence:0},422],['GET','/api/v1/consent?ownerId=other',undefined,422]])test('invalid/authless input never reaches pool '+method+':'+status,async()=>{const f=fixture(),app=await createPostgresApplication(config(),{poolFactory:f.poolFactory,clock:()=>NOW});try{const response=await app.inject({method,url,payload});assert.equal(response.statusCode,status);safe(response);assert.equal(f.queries.length,0);assert.equal(f.connects,0);}finally{await app.close();}});
test('database query failure sanitized at actual HTTP boundary',async()=>{const f=fixture({queryError:new Error('private SQL fixture '+PASSWORD)}),app=await createPostgresApplication(config(),{poolFactory:f.poolFactory,clock:()=>NOW});try{const r=await app.inject({url:'/api/v1/auth/session',headers});assert.equal(r.statusCode,500);assert.equal(safe(r).error.code,'INTERNAL_ERROR');}finally{await app.close();}});
test('idle error disables new database work while liveness remains honest',async()=>{const f=fixture(),app=await createPostgresApplication(config(),{poolFactory:f.poolFactory,clock:()=>NOW});try{f.listener(new Error('private SQL fixture'));const r=await app.inject({url:'/api/v1/auth/session',headers});assert.equal(r.statusCode,500);assert.equal(safe(r).error.code,'INTERNAL_ERROR');assert.equal(f.queries.length,0);const h=await app.inject({url:'/api/v1/health'});assert.equal(h.json().data.database,'not-checked');}finally{await app.close();}});
test('app.close releases once without a query',async()=>{const f=fixture(),app=await createPostgresApplication(config(),{poolFactory:f.poolFactory});await Promise.all([app.close(),app.close()]);assert.equal(f.ends,1);assert.equal(f.queries.length,0);});
test('close failure is observable and not retried',async()=>{const failure=new Error('synthetic close failure'),f=fixture({closeError:failure}),app=await createPostgresApplication(config(),{poolFactory:f.poolFactory});await assert.rejects(()=>app.close(),e=>e===failure);assert.equal(f.ends,1);});
for(const options of [null,[],{clock:1},{poolFactory:1},{extra:true},Object.create({clock:()=>NOW})])test('invalid options rejected before resource construction '+String(options),async()=>{const f=fixture();await assert.rejects(()=>createPostgresApplication(config(),options),e=>e instanceof TypeError&&e.message==='Explicit database composition options required.');assert.equal(f.factories,0);});
test('composition options getters never run',async()=>{let reads=0;const options={};Object.defineProperty(options,'poolFactory',{enumerable:true,get(){reads++;throw new Error(PASSWORD);}});await assert.rejects(()=>createPostgresApplication(config(),options),/Explicit database composition options required/);assert.equal(reads,0);});
test('throwing composition proxy gets fixed error without input leak',async()=>{const options=new Proxy({}, {ownKeys(){throw new Error(PASSWORD);}});await assert.rejects(()=>createPostgresApplication(config(),options),e=>e instanceof TypeError&&e.message==='Explicit database composition options required.');});
test('invalid config rejected before pool factory',async()=>{const f=fixture();await assert.rejects(()=>createPostgresApplication({...config(),host:'192.0.2.1'},{poolFactory:f.poolFactory}),/Explicit QA database configuration required/);assert.equal(f.factories,0);});
// Transpile the actual source unchanged; replace only its two composition imports.
// These are finite failure-boundary cases, distinct from real Fastify tests above.
for(const stage of ['construct','hook','ready'])test('source VM fault preserves first '+stage+' error when cleanup also fails',async()=>{
 const primary=new Error('synthetic '+stage+' failure'),cleanup=new Error('synthetic cleanup failure');let created=0,closed=0;
 const source=fs.readFileSync(new URL('../src/bootstrap.ts',import.meta.url),'utf8');
 const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022},reportDiagnostics:true});
 assert.equal((compiled.diagnostics??[]).filter(d=>d.category===ts.DiagnosticCategory.Error).length,0);
 const exports={};
 const resources={sessionReader:{},consentReader:{},consentTransactions:{},async close(){closed++;throw cleanup;}};
 const app={addHook(){if(stage==='hook')throw primary;},async ready(){if(stage==='ready')throw primary;}};
 vm.runInNewContext(compiled.outputText,{exports,require(name){if(name==='./database/client.ts')return {createDatabaseResources(){created++;return resources;}};if(name==='./app.ts')return {createApplication(){if(stage==='construct')throw primary;return app;}};throw new Error('Unexpected fault-boundary import');}},{timeout:1000});
 await assert.rejects(()=>exports.createPostgresApplication(undefined),e=>e===primary);
 assert.equal(created,1);assert.equal(closed,1);
});
