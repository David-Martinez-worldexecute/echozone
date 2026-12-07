import test from 'node:test';
import assert from 'node:assert/strict';
import {DomainError, errorEnvelope} from '../src/core/errors.ts';
import {resolveSessionPrincipal} from '../src/modules/auth/session-principal.ts';
import {createPgSessionReader} from '../src/modules/auth/session-repository.ts';

// All QueryPort objects in this file are synthetic in-memory fixtures.
// These tests execute no SQL, PostgreSQL driver, connection, or listening port.
const NOW = 1796515200000;
const TOKEN = 'A'.repeat(43);
const DIGEST = '0f007385b6f9d4b7eeb2748605afe1a984a0a3bfa3f014d09e2a784ce9e5cd1a';
const OTHER_DIGEST = 'b'.repeat(64);
const FIELDS = ['id','ownerId','tokenDigest','createdAt','expiresAt','revokedAt','ownerUserId','ownerDisabledAt'];
const EXPECTED_SQL = 'SELECT s.id AS "id", s.owner_id AS "ownerId", s.token_digest AS "tokenDigest", s.created_at AS "createdAt", s.expires_at AS "expiresAt", s.revoked_at AS "revokedAt", u.id AS "ownerUserId", u.disabled_at AS "ownerDisabledAt" FROM auth_sessions s JOIN users u ON u.id = s.owner_id WHERE s.token_digest = $1 LIMIT 2';
const fresh = () => ({id:'session_a',ownerId:'owner_a',tokenDigest:DIGEST,createdAt:new Date(NOW-1000),expiresAt:new Date(NOW+1000),revokedAt:null,ownerUserId:'owner_a',ownerDisabledAt:null});
const expected = () => ({id:'session_a',ownerId:'owner_a',tokenDigest:DIGEST,createdAt:NOW-1000,expiresAt:NOW+1000,revokedAt:null,owner:{id:'owner_a',disabledAt:null}});
function memory(rows) {
  const calls = [];
  const database = {async query(...args) { calls.push({args, receiver:this}); return {rows}; }};
  return {calls, database, reader:createPgSessionReader(database)};
}
function fixedInternal(error) {
  assert.ok(error instanceof DomainError);
  assert.equal(error.code,'INTERNAL_ERROR');
  assert.equal(error.status,500);
  assert.equal(error.message,new DomainError('INTERNAL_ERROR').message);
  return true;
}
const bad = reader => assert.rejects(()=>reader.findByTokenDigest(DIGEST),fixedInternal);
const denied = reader => assert.rejects(()=>resolveSessionPrincipal(TOKEN,reader,()=>NOW),error=>error instanceof DomainError&&error.code==='AUTH_REQUIRED'&&error.status===401);

// Fixed positive examples and the externally reviewable SQL contract.
test('construction is inert and returns only the frozen AuthSessionReader capability',async()=>{
  let methodReads=0,queries=0;
  const database={get query(){methodReads++;return async()=>{queries++;return {rows:[]};};}};
  const reader=createPgSessionReader(database);
  assert.equal(methodReads,0);assert.equal(queries,0);
  assert.deepEqual(Reflect.ownKeys(reader),['findByTokenDigest']);assert.ok(Object.isFrozen(reader));
  assert.equal(await reader.findByTokenDigest(DIGEST),null);
  assert.equal(methodReads,1);assert.equal(queries,1);
});
test('fixed pg Date example maps every explicit alias to StoredAuthSession',async()=>{
  const fixture=memory([fresh()]);
  assert.deepEqual(await fixture.reader.findByTokenDigest(DIGEST),expected());
  assert.equal(fixture.calls.length,1);
  assert.equal(fixture.calls[0].receiver,fixture.database);
});
test('SQL is a fixed SELECT with a users join, one placeholder and LIMIT 2',async()=>{
  const fixture=memory([fresh()]);await fixture.reader.findByTokenDigest(DIGEST);
  const {args}=fixture.calls[0];assert.equal(args.length,2);
  const [text,values]=args;
  assert.equal(text.replace(/\s+/g,' ').trim(),EXPECTED_SQL);
  assert.deepEqual(text.match(/\$[0-9]+/g),['$1']);
  assert.deepEqual(values,[DIGEST]);assert.ok(Array.isArray(values));
  assert.equal(text.includes(DIGEST),false);assert.equal(text.includes(TOKEN),false);
  assert.equal(values.includes(TOKEN),false);assert.equal(text.includes(';'),false);
});
test('no matching database row returns null',async()=>{
  const fixture=memory([]);assert.equal(await fixture.reader.findByTokenDigest(DIGEST),null);
  assert.equal(fixture.calls.length,1);
});
test('null-prototype rows containing own data fields are accepted',async()=>{
  const row=Object.assign(Object.create(null),fresh());
  assert.deepEqual(await memory([row]).reader.findByTokenDigest(DIGEST),expected());
});
test('frozen row input is accepted without mutation',async()=>{
  const row=Object.freeze(fresh());const before=Object.getOwnPropertyDescriptors(row);
  assert.deepEqual(await memory([row]).reader.findByTokenDigest(DIGEST),expected());
  assert.deepEqual(Object.getOwnPropertyDescriptors(row),before);
});
test('pg-like QueryResult class envelope with an own rows field is supported',async()=>{
  class QueryResult{constructor(){this.rows=[fresh()];}}
  const reader=createPgSessionReader({async query(){return new QueryResult();}});
  assert.deepEqual(await reader.findByTokenDigest(DIGEST),expected());
});
test('null-prototype result envelope with an own rows field is supported',async()=>{
  const result=Object.assign(Object.create(null),{rows:[fresh()]});
  assert.deepEqual(await createPgSessionReader({async query(){return result;}}).findByTokenDigest(DIGEST),expected());
});
for(const count of [2,3])test('duplicate lookup cardinality '+count+' fails with the fixed internal error',async()=>{
  const fixture=memory(Array.from({length:count},fresh));await bad(fixture.reader);
  assert.equal(fixture.calls.length,1);
});

// Caller input is checked before any query, including coercion-like objects.
const invalidDigests=[
  ['empty',''],['short','a'.repeat(63)],['long','a'.repeat(65)],['uppercase',DIGEST.toUpperCase()],
  ['mixed-case',DIGEST.slice(0,63)+'A'],['space-prefix',' '+DIGEST],['space-suffix',DIGEST+' '],
  ['line-feed',DIGEST+'\n'],['carriage-return',DIGEST+'\r'],['embedded-newline','a'.repeat(31)+'\n'+'b'.repeat(32)],
  ['non-hex','g'.repeat(64)],['unicode','ａ'.repeat(64)],['nul','a'.repeat(63)+'\0'],
  ['sql-fragment',"' OR '1'='1"],['raw-token',TOKEN],['Bearer-header','Bearer '+TOKEN],
  ['undefined',undefined],['null',null],['number',42],['boolean',false],['array',[DIGEST]],['boxed-string',new String(DIGEST)],
];
for(const [name,value] of invalidDigests)test('invalid digest '+name+' causes zero queries',async()=>{
  const fixture=memory([]);await assert.rejects(()=>fixture.reader.findByTokenDigest(value),fixedInternal);
  assert.equal(fixture.calls.length,0);
});
test('digest objects are never coerced or inspected through user methods',async()=>{
  let touches=0;const value={toString(){touches++;throw new Error('coercion');},valueOf(){touches++;throw new Error('coercion');},[Symbol.toPrimitive](){touches++;throw new Error('coercion');}};
  const fixture=memory([]);await assert.rejects(()=>fixture.reader.findByTokenDigest(value),fixedInternal);
  assert.equal(touches,0);assert.equal(fixture.calls.length,0);
});
for(const digest of ['0'.repeat(64),'f'.repeat(64),'0123456789abcdef'.repeat(4)])test('canonical digest alphabet boundary '+digest.slice(0,4)+' is accepted unchanged',async()=>{
  const fixture=memory([]);assert.equal(await fixture.reader.findByTokenDigest(digest),null);
  assert.deepEqual(fixture.calls[0].args[1],[digest]);
});
test('each lookup gets a new one-element parameter array while the SQL text stays identical',async()=>{
  const fixture=memory([]);
  await fixture.reader.findByTokenDigest(DIGEST);await fixture.reader.findByTokenDigest(OTHER_DIGEST);
  assert.equal(fixture.calls.length,2);
  assert.equal(fixture.calls[0].args[0],fixture.calls[1].args[0]);
  assert.deepEqual(fixture.calls[0].args[1],[DIGEST]);assert.deepEqual(fixture.calls[1].args[1],[OTHER_DIGEST]);
  assert.notEqual(fixture.calls[0].args[1],fixture.calls[1].args[1]);
});
test('concurrent lookups keep their digest parameters and owners separate',async()=>{
  const calls=[];
  const database={async query(text,values){calls.push([text,values]);await Promise.resolve();const row=fresh();row.tokenDigest=values[0];if(values[0]===OTHER_DIGEST){row.id='session_b';row.ownerId='owner_b';row.ownerUserId='owner_b';}return {rows:[row]};}};
  const reader=createPgSessionReader(database);
  const [a,b]=await Promise.all([reader.findByTokenDigest(DIGEST),reader.findByTokenDigest(OTHER_DIGEST)]);
  assert.equal(a.id,'session_a');assert.equal(a.owner.id,'owner_a');assert.equal(b.id,'session_b');assert.equal(b.owner.id,'owner_b');
  assert.equal(a.tokenDigest,DIGEST);assert.equal(b.tokenDigest,OTHER_DIGEST);
  assert.equal(calls.length,2);assert.notEqual(calls[0][1],calls[1][1]);
});

// Rows have a closed output projection; required input fields must be own data.
for(const key of FIELDS)test('missing database alias '+key+' fails closed',async()=>{
  const row=fresh();delete row[key];await bad(memory([row]).reader);
});
for(const key of FIELDS)test('getter database alias '+key+' is rejected without execution',async()=>{
  let reads=0;const row=fresh();Object.defineProperty(row,key,{enumerable:true,get(){reads++;throw new Error('getter must not run');}});
  await bad(memory([row]).reader);assert.equal(reads,0);
});
for(const key of FIELDS)test('inherited database alias '+key+' is rejected without reading it',async()=>{
  let reads=0;const row=fresh();delete row[key];
  Object.setPrototypeOf(row,Object.defineProperty({},key,{get(){reads++;throw new Error('inherited getter must not run');}}));
  await bad(memory([row]).reader);assert.equal(reads,0);
});
test('non-enumerable own data aliases are accepted',async()=>{
  const row={};for(const [key,value] of Object.entries(fresh()))Object.defineProperty(row,key,{value});
  assert.deepEqual(await memory([row]).reader.findByTokenDigest(DIGEST),expected());
});
for(const [name,value] of [['null',null],['undefined',undefined],['array',[]],['number',1],['string','row'],['boolean',true],['function',()=>{}],['map',new Map()],['Date',new Date(NOW)]])test('malformed database row '+name+' uses the fixed internal error',async()=>{
  await bad(memory([value]).reader);
});
test('class instances are rejected as row records',async()=>{
  class Row{constructor(){Object.assign(this,fresh());}}
  await bad(memory([new Row()]).reader);
});
test('rows inheriting all required fields are rejected',async()=>{
  await bad(memory([Object.create(fresh())]).reader);
});
test('unknown getters including raw token, password and source text are neither read nor copied',async()=>{
  let reads=0;const row=fresh();
  for(const key of ['token','passwordHash','originalText','sourceQuotes'])Object.defineProperty(row,key,{enumerable:true,get(){reads++;throw new Error('unknown field must not be read');}});
  const value=await memory([row]).reader.findByTokenDigest(DIGEST);
  assert.deepEqual(value,expected());assert.equal(reads,0);
  assert.deepEqual(Reflect.ownKeys(value).sort(),['createdAt','expiresAt','id','owner','ownerId','revokedAt','tokenDigest'].sort());
  assert.deepEqual(Reflect.ownKeys(value.owner).sort(),['disabledAt','id']);
});

for(const key of ['id','ownerId','ownerUserId'])for(const [name,value] of [['empty',''],['too-long','a'.repeat(101)],['space','owner a'],['number',7],['null',null]])test('invalid identifier '+key+' '+name+' is rejected',async()=>{
  const row=fresh();row[key]=value;await bad(memory([row]).reader);
});
test('identifier boundary of one and one hundred characters remains supported',async()=>{
  const row=fresh();row.id='s';row.ownerId='a'.repeat(100);row.ownerUserId=row.ownerId;
  const value=await memory([row]).reader.findByTokenDigest(DIGEST);
  assert.equal(value.id,'s');assert.equal(value.ownerId,row.ownerId);assert.equal(value.owner.id,row.ownerId);
});
test('joined owner mismatch is an internal integrity failure',async()=>{
  const row=fresh();row.ownerUserId='other_owner';await bad(memory([row]).reader);
});
for(const [name,value] of [['wrong-valid-digest',OTHER_DIGEST],['uppercase',DIGEST.toUpperCase()],['missing-value',undefined],['boxed',new String(DIGEST)],['newline',DIGEST+'\n']])test('returned digest '+name+' is rejected',async()=>{
  const row=fresh();row.tokenDigest=value;await bad(memory([row]).reader);
});

// pg TIMESTAMPTZ conversion never accepts strings, raw numbers or coercible data.
const invalidDates=[
  ['undefined',()=>undefined],['invalid-Date',()=>new Date(NaN)],['ISO-string',()=>new Date(NOW).toISOString()],
  ['milliseconds-number',()=>NOW],['zero-number',()=>0],['boolean',()=>false],['bigint',()=>BigInt(NOW)],
  ['date-like-record',()=>({getTime(){return NOW;}})],['fake-Date-prototype',()=>Object.create(Date.prototype)],
  ['Date-proxy',()=>new Proxy(new Date(NOW),{})],
];
for(const key of ['createdAt','expiresAt','revokedAt','ownerDisabledAt'])for(const [name,make] of invalidDates)test('timestamp '+key+' '+name+' is rejected without conversion',async()=>{
  const row=fresh();row[key]=make();await bad(memory([row]).reader);
});
for(const key of ['createdAt','expiresAt'])test('required timestamp '+key+' rejects null',async()=>{
  const row=fresh();row[key]=null;await bad(memory([row]).reader);
});
for(const key of ['revokedAt','ownerDisabledAt'])test('nullable timestamp '+key+' accepts a Date and maps exactly',async()=>{
  const row=fresh();row[key]=new Date(NOW-500);
  const value=await memory([row]).reader.findByTokenDigest(DIGEST);
  assert.equal(key==='revokedAt'?value.revokedAt:value.owner.disabledAt,NOW-500);
});
test('Date zero, negative epoch and full valid Date bounds remain safe integer milliseconds',async()=>{
  const row=fresh();row.createdAt=new Date(-8640000000000000);row.expiresAt=new Date(8640000000000000);row.revokedAt=new Date(0);row.ownerDisabledAt=new Date(-1);
  const value=await memory([row]).reader.findByTokenDigest(DIGEST);
  assert.equal(value.createdAt,-8640000000000000);assert.equal(value.expiresAt,8640000000000000);
  assert.equal(value.revokedAt,0);assert.equal(value.owner.disabledAt,-1);
  for(const v of [value.createdAt,value.expiresAt,value.revokedAt,value.owner.disabledAt])assert.ok(Number.isSafeInteger(v));
});
test('timestamp conversion bypasses a Date getTime getter and coercion hooks',async()=>{
  let reads=0;const row=fresh();
  Object.defineProperty(row.createdAt,'getTime',{get(){reads++;throw new Error('method getter');}});
  Object.defineProperty(row.createdAt,Symbol.toPrimitive,{value:()=>{reads++;throw new Error('coercion');}});
  assert.deepEqual(await memory([row]).reader.findByTokenDigest(DIGEST),expected());assert.equal(reads,0);
});
test('timestamp objects with coercion methods are rejected without using the methods',async()=>{
  let reads=0;const row=fresh();row.createdAt={valueOf(){reads++;return NOW;},toString(){reads++;return String(NOW);}};
  await bad(memory([row]).reader);assert.equal(reads,0);
});
test('timestamp normalization is independent of the process default time zone',async()=>{
  const row=fresh();row.createdAt=new Date('2026-12-06T08:00:00.123+08:00');row.expiresAt=new Date('2026-12-06T00:00:01.456Z');
  const value=await memory([row]).reader.findByTokenDigest(DIGEST);
  assert.equal(value.createdAt,1796515200123);assert.equal(value.expiresAt,1796515201456);
});

// Malformed result envelopes and array elements must not execute getters.
for(const [name,result] of [['null',null],['undefined',undefined],['array',[]],['missing-rows',{}],['rows-null',{rows:null}],['rows-object',{rows:{}}],['rows-string',{rows:'x'}]])test('malformed query result '+name+' is a fixed internal error',async()=>{
  await bad(createPgSessionReader({async query(){return result;}}));
});
test('rows envelope getter is rejected without execution',async()=>{
  let reads=0;const result={get rows(){reads++;throw new Error('rows getter');}};
  await bad(createPgSessionReader({async query(){return result;}}));assert.equal(reads,0);
});
test('inherited rows envelope field is rejected',async()=>{
  const result=Object.create({rows:[fresh()]});await bad(createPgSessionReader({async query(){return result;}}));
});
test('array element getter is rejected without execution',async()=>{
  let reads=0;const rows=[];Object.defineProperty(rows,'0',{get(){reads++;throw new Error('element getter');}});
  await bad(memory(rows).reader);assert.equal(reads,0);
});
test('array hole is rejected as a missing own data element',async()=>{
  await bad(memory(new Array(1)).reader);
});
test('proxy descriptor failure in a database row is mapped to the fixed internal error',async()=>{
  const row=new Proxy(fresh(),{getOwnPropertyDescriptor(){throw new Error('synthetic descriptor fault');}});
  await bad(memory([row]).reader);
});

// Query errors are outside normalization and are propagated by identity.
for(const [name,failure] of [['Error',new Error('synthetic driver detail')],['DomainError',new DomainError('AUTH_REQUIRED')],['plain-object',{code:'fixture-db-failure'}],['string','fixture failure'],['null',null]])test('database rejection '+name+' is propagated unchanged',async()=>{
  let calls=0;const reader=createPgSessionReader({async query(){calls++;throw failure;}});
  let caught=false;try{await reader.findByTokenDigest(DIGEST);}catch(error){caught=true;assert.equal(error,failure);}
  assert.ok(caught);assert.equal(calls,1);
});
test('synchronous query throw is propagated unchanged',async()=>{
  const failure=new Error('synthetic synchronous failure');
  const reader=createPgSessionReader({query(){throw failure;}});
  await assert.rejects(()=>reader.findByTokenDigest(DIGEST),error=>error===failure);
});
test('the existing common error mapper hides a propagated driver error',async()=>{
  const failure=new Error('synthetic private driver detail');
  const reader=createPgSessionReader({async query(){throw failure;}});
  let thrown;try{await reader.findByTokenDigest(DIGEST);}catch(error){thrown=error;}
  assert.equal(thrown,failure);
  const response=errorEnvelope(thrown,'repository-fixture');
  assert.equal(response.status,500);assert.equal(response.body.error.code,'INTERNAL_ERROR');
  assert.equal(JSON.stringify(response).includes(failure.message),false);
});

// Snapshot ownership and integration with the existing authentication boundary.
test('returned object and owner are independent frozen snapshots',async()=>{
  const row=fresh();const fixture=memory([row]);const value=await fixture.reader.findByTokenDigest(DIGEST);
  assert.notEqual(value,row);assert.ok(Object.isFrozen(value));assert.ok(Object.isFrozen(value.owner));
  row.id='changed_session';row.ownerId='changed_owner';row.ownerUserId='changed_owner';row.tokenDigest=OTHER_DIGEST;
  row.createdAt.setTime(0);row.expiresAt.setTime(0);row.revokedAt=new Date(0);row.ownerDisabledAt=new Date(0);
  assert.deepEqual(value,expected());
});
test('separate reads allocate independent result and nested owner snapshots',async()=>{
  const fixture=memory([fresh()]);const a=await fixture.reader.findByTokenDigest(DIGEST);const b=await fixture.reader.findByTokenDigest(DIGEST);
  assert.deepEqual(a,b);assert.notEqual(a,b);assert.notEqual(a.owner,b.owner);
});
test('mapping a row leaves its descriptors and Date milliseconds unchanged',async()=>{
  const row=fresh();const before=Object.getOwnPropertyDescriptors(row);const dates=[row.createdAt.getTime(),row.expiresAt.getTime()];
  await memory([row]).reader.findByTokenDigest(DIGEST);
  assert.deepEqual(Object.getOwnPropertyDescriptors(row),before);assert.deepEqual([row.createdAt.getTime(),row.expiresAt.getTime()],dates);
});
test('an invalid owner row is left unchanged on failure',async()=>{
  const row=fresh();row.ownerUserId='mismatch';const before=Object.getOwnPropertyDescriptors(row);
  await bad(memory([row]).reader);assert.deepEqual(Object.getOwnPropertyDescriptors(row),before);
});
test('an active mapped session establishes the existing minimal Principal using only its digest at query',async()=>{
  const fixture=memory([fresh()]);const principal=await resolveSessionPrincipal(TOKEN,fixture.reader,()=>NOW);
  assert.deepEqual(principal,{kind:'authenticated',userId:'owner_a',sessionId:'session_a'});
  assert.deepEqual(fixture.calls[0].args[1],[DIGEST]);assert.equal(fixture.calls[0].args[1].includes(TOKEN),false);
});
test('empty mapped lookup is denied by the existing authentication boundary',async()=>{
  await denied(memory([]).reader);
});
for(const [name,patch] of [['revoked',row=>{row.revokedAt=new Date(NOW-1);}],['disabled-owner',row=>{row.ownerDisabledAt=new Date(NOW-1);}],['expired',row=>{row.createdAt=new Date(NOW-2000);row.expiresAt=new Date(NOW);}],['future-created',row=>{row.createdAt=new Date(NOW+1);row.expiresAt=new Date(NOW+2000);}]])test('mapped '+name+' record remains an authentication denial',async()=>{
  const row=fresh();patch(row);await denied(memory([row]).reader);
});
