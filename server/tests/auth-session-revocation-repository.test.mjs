import test from 'node:test';
import assert from 'node:assert/strict';
import {DomainError, errorEnvelope} from '../src/core/errors.ts';
import {createPgSessionRevoker} from '../src/modules/auth/revocation-repository.ts';

// Finite, explicit QueryPort fixtures only. No SQL execution, driver or connection.
const AT = 1796515200123;
const DIGEST = 'a'.repeat(64);
const OTHER_DIGEST = 'b'.repeat(64);
const ACTOR = Object.freeze({kind:'authenticated', userId:'owner_a', sessionId:'session_a'});
const ROW_FIELDS = ['id', 'ownerId', 'tokenDigest', 'revokedAt'];
const EXPECTED_SQL = 'UPDATE auth_sessions AS s SET revoked_at = $4::timestamptz FROM users AS u WHERE s.id = $1 AND s.owner_id = $2 AND s.token_digest = $3 AND u.id = s.owner_id AND u.disabled_at IS NULL AND s.revoked_at IS NULL AND s.created_at <= $4::timestamptz AND s.expires_at > $4::timestamptz RETURNING s.id AS "id", s.owner_id AS "ownerId", s.token_digest AS "tokenDigest", s.revoked_at AS "revokedAt"';
const fresh = (at=AT) => ({id:ACTOR.sessionId, ownerId:ACTOR.userId, tokenDigest:DIGEST, revokedAt:new Date(at)});

function fixturePromise(promise) {
  const calls = [];
  const database = {query(text, values) {calls.push({text, values, receiver:this}); return promise;}};
  return {calls, database, revoker:createPgSessionRevoker(database)};
}
function fixture(result) {return fixturePromise(Promise.resolve(result));}
function fixedInternal(error) {
  assert.ok(error instanceof DomainError);
  assert.equal(error.code, 'INTERNAL_ERROR');
  assert.equal(error.status, 500);
  assert.equal(error.message, new DomainError('INTERNAL_ERROR').message);
  assert.deepEqual(Reflect.ownKeys(error).filter(key=>key!=='stack').sort(), ['code','message','name','status'].sort());
  return true;
}
async function badInput(principal, digest, at) {
  const f = fixture();
  await assert.rejects(()=>f.revoker.revokeCurrent(principal, digest, at), fixedInternal);
  assert.equal(f.calls.length, 0);
}
async function badResult(result) {
  const f = fixture(result);
  await assert.rejects(()=>f.revoker.revokeCurrent(ACTOR, DIGEST, AT), fixedInternal);
  assert.equal(f.calls.length, 1);
}
async function badResultPromise(promise) {
  const f = fixturePromise(promise);
  await assert.rejects(()=>f.revoker.revokeCurrent(ACTOR, DIGEST, AT), fixedInternal);
  assert.equal(f.calls.length, 1);
}

// Positive paths and the complete immutable SQL contract.
test('construction is inert and exposes only a frozen revokeCurrent capability', async()=>{
  let reads=0, calls=0;
  const database={get query(){reads++; return function(){calls++; return Promise.resolve({rows:[]});};}};
  const revoker=createPgSessionRevoker(database);
  assert.equal(reads,0); assert.equal(calls,0);
  assert.deepEqual(Reflect.ownKeys(revoker),['revokeCurrent']); assert.ok(Object.isFrozen(revoker));
  assert.equal(await revoker.revokeCurrent(ACTOR,DIGEST,AT),false);
  assert.equal(reads,1); assert.equal(calls,1);
});

test('one fixed UPDATE binds current session owner digest and ISO instant in order', async()=>{
  const f=fixture({rows:[fresh()]});
  assert.equal(await f.revoker.revokeCurrent(ACTOR,DIGEST,AT),true);
  assert.equal(f.calls.length,1);
  const call=f.calls[0];
  assert.equal(call.text.replace(/\s+/g,' ').trim(),EXPECTED_SQL);
  assert.deepEqual(call.values,[ACTOR.sessionId,ACTOR.userId,DIGEST,new Date(AT).toISOString()]);
  assert.ok(call.values.every(value=>typeof value==='string'));
  assert.strictEqual(call.receiver,f.database);
  assert.doesNotMatch(call.text,/\b(?:DELETE|INSERT|SELECT|BEGIN|COMMIT)\b/i);
  assert.equal((call.text.match(/\$4/g)||[]).length,3);
});

test('different trusted identity and digest change values rather than SQL text', async()=>{
  const actor=Object.freeze({kind:'authenticated',userId:'owner_b',sessionId:'session_b'});
  const f=fixture({rows:[{id:'session_b',ownerId:'owner_b',tokenDigest:OTHER_DIGEST,revokedAt:new Date(AT)}]});
  assert.equal(await f.revoker.revokeCurrent(actor,OTHER_DIGEST,AT),true);
  assert.equal(f.calls[0].text.replace(/\s+/g,' ').trim(),EXPECTED_SQL);
  assert.deepEqual(f.calls[0].values,['session_b','owner_b',OTHER_DIGEST,new Date(AT).toISOString()]);
  assert.equal(f.calls.length,1);
});

test('zero rows return false once without mutating the result or principal', async()=>{
  const rows=Object.freeze([]), result=Object.freeze({rows});
  const f=fixture(result), before=Object.getOwnPropertyDescriptors(ACTOR);
  assert.equal(await f.revoker.revokeCurrent(ACTOR,DIGEST,AT),false);
  assert.deepEqual(Object.getOwnPropertyDescriptors(ACTOR),before);
  assert.deepEqual(result,{rows:[]}); assert.equal(f.calls.length,1);
});

test('one complete frozen row returns true without mutating inputs rows or Date', async()=>{
  const row=fresh(), date=row.revokedAt, before=Object.getOwnPropertyDescriptors(row);
  Object.freeze(date); Object.freeze(row);
  const descriptors=Object.getOwnPropertyDescriptors(row);
  const rows=Object.freeze([row]), result=Object.freeze({rows});
  const f=fixture(result);
  assert.equal(await f.revoker.revokeCurrent(ACTOR,DIGEST,AT),true);
  assert.deepEqual(Object.getOwnPropertyDescriptors(row),descriptors);
  assert.strictEqual(row.revokedAt,before.revokedAt.value);
  assert.equal(Date.prototype.getTime.call(date),AT);
  assert.strictEqual(result.rows,rows); assert.equal(f.calls.length,1);
});

test('null prototype own data rows and principals are accepted', async()=>{
  const actor=Object.assign(Object.create(null),ACTOR);
  const row=Object.assign(Object.create(null),fresh());
  const f=fixture({rows:[row]});
  assert.equal(await f.revoker.revokeCurrent(actor,DIGEST,AT),true);
  assert.equal(Object.getPrototypeOf(actor),null); assert.equal(Object.getPrototypeOf(row),null);
});

test('pg QueryResult class instances are accepted when rows is own data', async()=>{
  class QueryResult {constructor(rows){this.command='UPDATE';this.rowCount=rows.length;this.rows=rows;}}
  for(const rows of [[],[fresh()]]) {
    const f=fixture(new QueryResult(rows));
    assert.equal(await f.revoker.revokeCurrent(ACTOR,DIGEST,AT),rows.length===1);
    assert.equal(f.calls.length,1);
  }
});

test('inclusive Date endpoints epoch and negative zero bind valid ISO strings', async()=>{
  for(const at of [-8640000000000000,-1,-0,0,1,8640000000000000]) {
    const f=fixture({rows:[fresh(at)]});
    assert.equal(await f.revoker.revokeCurrent(ACTOR,DIGEST,at),true);
    assert.deepEqual(f.calls[0].values,[ACTOR.sessionId,ACTOR.userId,DIGEST,new Date(at).toISOString()]);
    assert.equal(f.calls.length,1);
  }
});

// Every bad internal input must fail before even reading database.query.
test('primitive array function and null principals fail internally before query', async()=>{
  for(const value of [undefined,null,false,0,'authenticated',[],()=>{}]) await badInput(value,DIGEST,AT);
});

test('invalid missing and overlong principal fields fail internally before query', async()=>{
  for(const value of [
    {},{...ACTOR,kind:'anonymous'},{...ACTOR,userId:''},{...ACTOR,sessionId:''},
    {...ACTOR,userId:'x'.repeat(101)},{...ACTOR,sessionId:'x'.repeat(101)},
    {...ACTOR,userId:'owner a'},{...ACTOR,sessionId:'session/a'},
    {...ACTOR,userId:1},{...ACTOR,sessionId:null},
  ]) await badInput(value,DIGEST,AT);
});

test('principal accessors are rejected without evaluating them', async()=>{
  let reads=0;
  for(const key of ['kind','userId','sessionId']) {
    const actor={...ACTOR};
    Object.defineProperty(actor,key,{get(){reads++;throw new Error('private getter');},enumerable:true});
    await badInput(actor,DIGEST,AT);
  }
  assert.equal(reads,0);
});

test('inherited class extra and symbol principal fields fail before query', async()=>{
  class Actor {constructor(){Object.assign(this,ACTOR);}}
  for(const actor of [Object.create(ACTOR),new Actor(),{...ACTOR,extra:true},{...ACTOR,[Symbol('extra')]:true}]) {
    await badInput(actor,DIGEST,AT);
  }
});

test('hostile principal reflection and revoked proxies produce only fixed internal errors', async()=>{
  const detail=new Error('private principal trap');
  for(const handler of [
    {getPrototypeOf(){throw detail;}}, {ownKeys(){throw detail;}},
    {getOwnPropertyDescriptor(){throw detail;}},
  ]) await badInput(new Proxy({...ACTOR},handler),DIGEST,AT);
  const r=Proxy.revocable({...ACTOR},{}); r.revoke();
  await badInput(r.proxy,DIGEST,AT);
});

test('digest must be primitive exactly 64 lower hexadecimal characters', async()=>{
  for(const digest of [undefined,null,1,[],{},'','a'.repeat(63),'a'.repeat(65),'A'.repeat(64),'g'.repeat(64),'a'.repeat(63)+'\n',new String(DIGEST)]) {
    await badInput(ACTOR,digest,AT);
  }
});

test('at must be a safe integer inside the inclusive Date range', async()=>{
  for(const at of [undefined,null,'0',0n,true,NaN,Infinity,-Infinity,1.5,-1.5,Number.MAX_SAFE_INTEGER,Number.MIN_SAFE_INTEGER,8640000000000001,-8640000000000001,Number.MAX_SAFE_INTEGER+1]) {
    await badInput(ACTOR,DIGEST,at);
  }
});

test('input coercion hooks and the query getter are never touched on bad inputs', async()=>{
  let coercions=0,reads=0;
  const poison={toString(){coercions++;throw new Error('private coercion');},valueOf(){coercions++;throw new Error('private coercion');}};
  const revoker=createPgSessionRevoker({get query(){reads++;throw new Error('query must stay unread');}});
  await assert.rejects(()=>revoker.revokeCurrent(ACTOR,poison,AT),fixedInternal);
  await assert.rejects(()=>revoker.revokeCurrent(ACTOR,DIGEST,poison),fixedInternal);
  await assert.rejects(()=>revoker.revokeCurrent(null,DIGEST,AT),fixedInternal);
  assert.equal(coercions,0); assert.equal(reads,0);
});

// Result data is checked independently of query execution errors.
test('invalid QueryResult primitives arrays functions and missing rows fail once', async()=>{
  for(const result of [undefined,null,1,'result',false,[],()=>{},{},new Date(AT)]) await badResult(result);
});

test('rows inherited from a prototype are rejected', async()=>{
  await badResult(Object.create({rows:[]}));
  await badResult(Object.create({rows:[fresh()]}));
});

test('rows getters are rejected without executing the getter', async()=>{
  let reads=0;
  await badResult({get rows(){reads++;throw new Error('private rows getter');}});
  assert.equal(reads,0);
});

test('rows must be an actual array rather than null object or arraylike', async()=>{
  for(const rows of [null,undefined,{},new Set(),{0:fresh(),length:1},'rows']) await badResult({rows});
});

test('multiple returned rows are an internal error with no second query', async()=>{
  await badResult({rows:[fresh(),fresh()]});
  await badResult({rows:[fresh(),fresh(),fresh()]});
});

test('a sparse one element array is not a returned row', async()=>{
  await badResult({rows:new Array(1)});
  const rows=new Array(1); Object.setPrototypeOf(rows,{0:fresh()});
  await badResult({rows});
});

test('a returned row array accessor is rejected without executing it', async()=>{
  let reads=0; const rows=[];
  Object.defineProperty(rows,'0',{get(){reads++;throw new Error('private index getter');},configurable:true});
  await badResult({rows}); assert.equal(reads,0);
});

test('hostile rows length and index descriptors are mapped without exposing traps', async()=>{
  const detail=new Error('private array trap');
  for(const target of ['length','0']) {
    const rows=new Proxy([fresh()],{getOwnPropertyDescriptor(object,key){if(key===target)throw detail;return Reflect.getOwnPropertyDescriptor(object,key);}});
    await badResult({rows});
  }
});

test('rows must contain a plain or null prototype object', async()=>{
  class Row {constructor(){Object.assign(this,fresh());}}
  for(const row of [null,undefined,1,'row',[],()=>{},new Row(),Object.create(fresh()),new Date(AT)]) {
    await badResult({rows:[row]});
  }
});

test('every returned field must exist as own data', async()=>{
  for(const key of ROW_FIELDS) {
    const row=fresh(); delete row[key]; await badResult({rows:[row]});
  }
});

test('each returned field accessor is rejected without invoking it', async()=>{
  let reads=0;
  for(const key of ROW_FIELDS) {
    const row=fresh(); Object.defineProperty(row,key,{get(){reads++;throw new Error('private field getter');},enumerable:true});
    await badResult({rows:[row]});
  }
  assert.equal(reads,0);
});

test('extra enumerable nonenumerable and symbol row keys are rejected', async()=>{
  for(const key of ['extra',Symbol('extra')]) {
    for(const enumerable of [true,false]) {
      const row=fresh(); Object.defineProperty(row,key,{value:'private extra',enumerable});
      await badResult({rows:[row]});
    }
  }
});

test('each returned identity field must equal its corresponding SQL binding', async()=>{
  for(const [key,value] of [['id','session_b'],['ownerId','owner_b'],['tokenDigest',OTHER_DIGEST],['id',null],['ownerId',1],['tokenDigest',DIGEST.toUpperCase()]]) {
    const row=fresh(); row[key]=value; await badResult({rows:[row]});
  }
});

test('revokedAt must be a valid Date at exactly the requested millisecond', async()=>{
  for(const value of [null,undefined,AT,String(AT),new Date(AT).toISOString(),new Date(NaN),new Date(AT-1),new Date(AT+1),new Date(8640000000000001),{getTime(){return AT;}}]) {
    const row=fresh(); row.revokedAt=value; await badResult({rows:[row]});
  }
});

test('Date instance getTime overrides are ignored rather than executed', async()=>{
  let reads=0;
  const date=new Date(AT); Object.defineProperty(date,'getTime',{get(){reads++;throw new Error('private getTime');}});
  const f=fixture({rows:[{...fresh(),revokedAt:date}]});
  assert.equal(await f.revoker.revokeCurrent(ACTOR,DIGEST,AT),true); assert.equal(reads,0);
});

test('Date lookalikes proxies and invalid subclasses fail their intrinsic time check', async()=>{
  class InvalidDate extends Date {constructor(){super(NaN);} getTime(){return AT;}}
  for(const value of [Object.create(Date.prototype),new Proxy(new Date(AT),{}),new InvalidDate()]) {
    await badResult({rows:[{...fresh(),revokedAt:value}]});
  }
  const r=Proxy.revocable(new Date(AT),{}); r.revoke();
  await badResult({rows:[{...fresh(),revokedAt:r.proxy}]});
});

test('row prototype key and descriptor trap errors become fixed internal errors', async()=>{
  const detail=new Error('private row trap');
  for(const handler of [
    {getPrototypeOf(){throw detail;}}, {ownKeys(){throw detail;}},
    {getOwnPropertyDescriptor(){throw detail;}},
  ]) await badResult({rows:[new Proxy(fresh(),handler)]});
});

test('QueryResult descriptor trap errors become fixed internal errors', async()=>{
  const detail=new Error('private result descriptor');
  await badResult(new Proxy({rows:[fresh()]},{getOwnPropertyDescriptor(){throw detail;}}));
});

test('a top level proxy revoked after Promise fulfillment fails during result parsing', async()=>{
  const r=Proxy.revocable({rows:[fresh()]},{});
  const promise=Promise.resolve(r.proxy); // Fulfill while then can still be inspected.
  r.revoke();
  await badResultPromise(promise); // query returns this same Promise without async re-assimilation.
});

test('a revoked row proxy is contained by result parsing', async()=>{
  const r=Proxy.revocable(fresh(),{}); r.revoke();
  await badResult({rows:[r.proxy]});
});

test('a revoked rows proxy is contained by result parsing', async()=>{
  const r=Proxy.revocable([fresh()],{}); r.revoke();
  await badResult({rows:r.proxy});
});

test('query rejection preserves the exact original error and never retries', async()=>{
  const detail=new Error('private SQL failure'); let calls=0;
  const database={query(){calls++;return Promise.reject(detail);}};
  const revoker=createPgSessionRevoker(database);
  await assert.rejects(()=>revoker.revokeCurrent(ACTOR,DIGEST,AT),error=>{
    assert.strictEqual(error,detail);
    const mapped=errorEnvelope(error,'revocation_fixture'); assert.equal(mapped.status,500);
    assert.ok(!JSON.stringify(mapped).includes('private SQL failure')); return true;
  });
  assert.equal(calls,1);
});

test('a synchronous query throw preserves identity and receives no retry', async()=>{
  const detail=new Error('private synchronous failure'); let calls=0;
  const revoker=createPgSessionRevoker({query(){calls++;throw detail;}});
  await assert.rejects(()=>revoker.revokeCurrent(ACTOR,DIGEST,AT),error=>error===detail);
  assert.equal(calls,1);
});

test('a query method getter failure retains identity after valid input', async()=>{
  const detail=new Error('private query getter'); let reads=0;
  const revoker=createPgSessionRevoker({get query(){reads++;throw detail;}});
  await assert.rejects(()=>revoker.revokeCurrent(ACTOR,DIGEST,AT),error=>error===detail);
  assert.equal(reads,1);
});

test('principal changes during query cannot change the already captured binding checks', async()=>{
  const actor={...ACTOR}; let calls=0;
  const revoker=createPgSessionRevoker({query(text,values){
    calls++; assert.deepEqual(values,[ACTOR.sessionId,ACTOR.userId,DIGEST,new Date(AT).toISOString()]);
    actor.sessionId='session_b'; actor.userId='owner_b';
    return Promise.resolve({rows:[fresh()]});
  }});
  assert.equal(await revoker.revokeCurrent(actor,DIGEST,AT),true); assert.equal(calls,1);
});

test('required row fields may be nonenumerable when each is still exact own data', async()=>{
  const row={};
  for(const [key,value] of Object.entries(fresh())) Object.defineProperty(row,key,{value,enumerable:false});
  const f=fixture({rows:[row]});
  assert.equal(await f.revoker.revokeCurrent(ACTOR,DIGEST,AT),true); assert.equal(f.calls.length,1);
});
