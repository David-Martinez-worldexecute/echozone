import test from 'node:test';
import assert from 'node:assert/strict';
import {DomainError, errorEnvelope} from '../src/core/errors.ts';
import {createPgSessionIssuanceRepository} from '../src/modules/auth/issuance-repository.ts';

// Finite explicit QueryPort fixtures only: no SQL engine, driver, connection or listener.
const AT = 1796515200123;
const MAX_DATE = 8640000000000000;
const HASH = 'synthetic-expected-password-hash';
const DIGEST = 'a'.repeat(64);
const PASSWORD = 'synthetic-raw-password';
const TOKEN = 'synthetic-raw-bearer-token';
const RECORD = Object.freeze({id:'session_a', ownerId:'owner_a', tokenDigest:DIGEST, createdAt:AT, expiresAt:AT+60000});
const CREDENTIAL_FIELDS = ['id','passwordHash','disabledAt'];
const RECORD_FIELDS = ['id','ownerId','tokenDigest','createdAt','expiresAt'];
const RETURNED_FIELDS = [...RECORD_FIELDS,'revokedAt'];
const SELECT_SQL = 'SELECT id AS "id", password_hash AS "passwordHash", disabled_at AS "disabledAt" FROM users WHERE id=$1 LIMIT 2';
const INSERT_SQL = 'INSERT INTO auth_sessions (id,owner_id,token_digest,created_at,expires_at,revoked_at) SELECT $1,u.id,$3,$4::timestamptz,$5::timestamptz,NULL FROM users AS u WHERE u.id=$2 AND u.password_hash=$6 AND u.disabled_at IS NULL RETURNING id AS "id",owner_id AS "ownerId",token_digest AS "tokenDigest",created_at AS "createdAt",expires_at AS "expiresAt",revoked_at AS "revokedAt"';
const freshCredential = () => ({id:RECORD.ownerId,passwordHash:HASH,disabledAt:null});
const freshSession = (record=RECORD) => ({...record,createdAt:new Date(record.createdAt),expiresAt:new Date(record.expiresAt),revokedAt:null});

function fixturePromise(promise) {
  const calls=[];
  const database={query(text,values){calls.push({text,values,receiver:this});return promise;}};
  return {calls,database,repository:createPgSessionIssuanceRepository(database)};
}
function fixture(result) {return fixturePromise(Promise.resolve(result));}
function invoke(repository,mode) {
  return mode==='credential' ? repository.findCredentialByUserId(RECORD.ownerId) : repository.appendIfCredentialMatches(RECORD,HASH);
}
function fixedInternal(error) {
  assert.ok(error instanceof DomainError);
  assert.equal(error.code,'INTERNAL_ERROR');assert.equal(error.status,500);
  assert.equal(error.message,new DomainError('INTERNAL_ERROR').message);
  assert.deepEqual(Reflect.ownKeys(error).filter(key=>key!=='stack').sort(),['code','message','name','status'].sort());
  const mapped=errorEnvelope(error,'issuance_port_fixture');
  assert.equal(mapped.status,500);assert.equal(mapped.body.error.code,'INTERNAL_ERROR');
  assert.ok(!JSON.stringify(mapped).includes(HASH));return true;
}
async function badCredentialInput(userId) {
  const f=fixture({rows:[]});
  await assert.rejects(()=>f.repository.findCredentialByUserId(userId),fixedInternal);assert.equal(f.calls.length,0);
}
async function badAppendInput(record,hash) {
  const f=fixture({rows:[]});
  const expectedHash=arguments.length===1?HASH:hash;
  await assert.rejects(()=>f.repository.appendIfCredentialMatches(record,expectedHash),fixedInternal);assert.equal(f.calls.length,0);
}
async function badResult(mode,result) {
  const f=fixture(result);await assert.rejects(()=>invoke(f.repository,mode),fixedInternal);assert.equal(f.calls.length,1);
}
async function badResultPromise(mode,promise) {
  const f=fixturePromise(promise);await assert.rejects(()=>invoke(f.repository,mode),fixedInternal);assert.equal(f.calls.length,1);
}

// Fixed successful examples and complete SQL/parameter contracts.
test('construction reads no database capability and returns exactly two frozen methods',async()=>{
  let reads=0,calls=0;
  const repository=createPgSessionIssuanceRepository({get query(){reads++;return function(){calls++;return Promise.resolve({rows:[]});};}});
  assert.equal(reads,0);assert.equal(calls,0);assert.ok(Object.isFrozen(repository));
  assert.deepEqual(Reflect.ownKeys(repository),['findCredentialByUserId','appendIfCredentialMatches']);
  assert.equal(await repository.findCredentialByUserId(RECORD.ownerId),null);
  assert.equal(await repository.appendIfCredentialMatches(RECORD,HASH),false);
  assert.equal(reads,2);assert.equal(calls,2);
});
test('credential query uses the entire fixed SELECT and exactly one string parameter',async()=>{
  const f=fixture({rows:[freshCredential()]});const value=await f.repository.findCredentialByUserId(RECORD.ownerId);
  assert.equal(value.id,RECORD.ownerId);assert.equal(value.passwordHash,HASH);assert.equal(value.disabledAt,null);
  assert.equal(f.calls.length,1);assert.equal(f.calls[0].text,SELECT_SQL);
  assert.deepEqual(f.calls[0].values,[RECORD.ownerId]);assert.ok(f.calls[0].values.every(value=>typeof value==='string'));
  assert.strictEqual(f.calls[0].receiver,f.database);assert.equal(f.calls[0].text.includes(';'),false);
});
test('append uses the entire fixed INSERT SELECT and six strings in exact order',async()=>{
  const f=fixture({rows:[freshSession()]});assert.equal(await f.repository.appendIfCredentialMatches(RECORD,HASH),true);
  assert.equal(f.calls.length,1);assert.equal(f.calls[0].text,INSERT_SQL);
  assert.deepEqual(f.calls[0].values,[RECORD.id,RECORD.ownerId,DIGEST,new Date(AT).toISOString(),new Date(AT+60000).toISOString(),HASH]);
  assert.ok(f.calls[0].values.every(value=>typeof value==='string'));assert.strictEqual(f.calls[0].receiver,f.database);
  assert.equal(f.calls[0].text.includes(';'),false);
});
test('an alternate explicit identity and digest stay in parameters rather than SQL',async()=>{
  const record={id:'session_b',ownerId:'owner_b',tokenDigest:'b'.repeat(64),createdAt:0,expiresAt:1};
  const f=fixture({rows:[freshSession(record)]});assert.equal(await f.repository.appendIfCredentialMatches(record,'h'),true);
  assert.equal(f.calls[0].text,INSERT_SQL);assert.deepEqual(f.calls[0].values,['session_b','owner_b','b'.repeat(64),'1970-01-01T00:00:00.000Z','1970-01-01T00:00:00.001Z','h']);
});
test('zero own rows means null for credential and false for append without retries',async()=>{
  for(const mode of ['credential','append']) {
    const result=Object.freeze({rows:Object.freeze([])}),f=fixture(result);
    assert.equal(await invoke(f.repository,mode),mode==='credential'?null:false);assert.equal(f.calls.length,1);
    assert.ok(Object.isFrozen(result.rows));assert.equal(result.rows.length,0);
  }
});
test('credential is detached frozen own data with a nonenumerable immutable passwordHash',async()=>{
  const row=freshCredential(),f=fixture({rows:[row]});const value=await f.repository.findCredentialByUserId(RECORD.ownerId);
  assert.ok(Object.isFrozen(value));assert.notStrictEqual(value,row);
  assert.deepEqual(Reflect.ownKeys(value).sort(),CREDENTIAL_FIELDS.slice().sort());
  const property=Object.getOwnPropertyDescriptor(value,'passwordHash');
  assert.deepEqual(property,{value:HASH,writable:false,enumerable:false,configurable:false});
  assert.deepEqual(JSON.parse(JSON.stringify(value)),{id:RECORD.ownerId,disabledAt:null});
  assert.equal({...value}.passwordHash,undefined);row.passwordHash='changed';assert.equal(value.passwordHash,HASH);
});
test('credential accepts Date endpoints and epoch while exposing safe integer milliseconds',async()=>{
  for(const at of [-MAX_DATE,0,MAX_DATE]) {
    const row={...freshCredential(),disabledAt:new Date(at)},f=fixture({rows:[row]});
    const value=await f.repository.findCredentialByUserId(RECORD.ownerId);assert.equal(value.disabledAt,at);assert.ok(Number.isSafeInteger(value.disabledAt));
  }
});
test('one and maximum length identifiers and password hashes are accepted unchanged',async()=>{
  for(const [id,passwordHash] of [['x','h'],['x'.repeat(100),'h'.repeat(512)]]) {
    const f=fixture({rows:[{id,passwordHash,disabledAt:null}]});
    assert.equal((await f.repository.findCredentialByUserId(id)).passwordHash,passwordHash);assert.deepEqual(f.calls[0].values,[id]);
  }
});
test('append accepts Date endpoints epoch and a one millisecond lifetime',async()=>{
  for(const [createdAt,expiresAt] of [[-MAX_DATE,-MAX_DATE+1],[-1,0],[0,1],[MAX_DATE-1,MAX_DATE]]) {
    const record={...RECORD,createdAt,expiresAt},f=fixture({rows:[freshSession(record)]});
    assert.equal(await f.repository.appendIfCredentialMatches(record,HASH),true);
    assert.equal(f.calls[0].values[3],new Date(createdAt).toISOString());assert.equal(f.calls[0].values[4],new Date(expiresAt).toISOString());
  }
});
test('pg QueryResult class instances remain valid when rows is own data',async()=>{
  class Result {constructor(rows){this.rows=rows;}}
  for(const mode of ['credential','append']) {
    const f=fixture(new Result([mode==='credential'?freshCredential():freshSession()]));
    const value=await invoke(f.repository,mode);assert.equal(mode==='credential'?value.id:value,mode==='credential'?RECORD.ownerId:true);
  }
});
test('null prototype input and returned rows with nonenumerable own fields are accepted',async()=>{
  const record=Object.create(null),credential=Object.create(null),session=Object.create(null);
  for(const [key,value] of Object.entries(RECORD))Object.defineProperty(record,key,{value});
  for(const [key,value] of Object.entries(freshCredential()))Object.defineProperty(credential,key,{value});
  for(const [key,value] of Object.entries(freshSession()))Object.defineProperty(session,key,{value});
  const read=fixture({rows:[credential]}),append=fixture({rows:[session]});
  assert.equal((await read.repository.findCredentialByUserId(RECORD.ownerId)).passwordHash,HASH);
  assert.equal(await append.repository.appendIfCredentialMatches(record,HASH),true);
});
test('append leaves frozen record returned row dates and result untouched',async()=>{
  const row=freshSession();Object.freeze(row.createdAt);Object.freeze(row.expiresAt);Object.freeze(row);
  const result=Object.freeze({rows:Object.freeze([row])}),f=fixture(result);
  const before=Object.getOwnPropertyDescriptors(RECORD);assert.equal(await f.repository.appendIfCredentialMatches(RECORD,HASH),true);
  assert.deepEqual(Object.getOwnPropertyDescriptors(RECORD),before);assert.equal(row.createdAt.getTime(),AT);assert.equal(row.expiresAt.getTime(),AT+60000);
});
test('raw password and bearer token never appear in SQL bindings outputs or mapped errors',async()=>{
  const read=fixture({rows:[freshCredential()]}),append=fixture({rows:[freshSession()]});
  const value=await read.repository.findCredentialByUserId(RECORD.ownerId);assert.equal(await append.repository.appendIfCredentialMatches(RECORD,HASH),true);
  for(const text of [JSON.stringify(read.calls),JSON.stringify(append.calls),JSON.stringify(value),JSON.stringify(errorEnvelope(new Error(PASSWORD+TOKEN),'secret_fixture'))]) {
    assert.equal(text.includes(PASSWORD),false);assert.equal(text.includes(TOKEN),false);
  }
  assert.equal(append.calls[0].text.includes(HASH),false);assert.equal(append.calls[0].values[5],HASH);
});

// Invalid internal inputs reject before even reading the injected query method.
test('credential identifiers reject invalid primitive boxed and object values with zero queries',async()=>{
  for(const value of [null,undefined,0,1n,true,Symbol('id'),'', 'a'.repeat(101),'has space','bad.id','bad/id','x\n',new String('owner_a'),{},[]])await badCredentialInput(value);
});
test('credential identifier validation performs no object coercion and no query access',async()=>{
  let reads=0;const value={toString(){reads++;throw new Error('private coercion');},valueOf(){reads++;return RECORD.ownerId;}};
  const repository=createPgSessionIssuanceRepository({get query(){reads++;throw new Error('query accessed');}});
  await assert.rejects(()=>repository.findCredentialByUserId(value),fixedInternal);assert.equal(reads,0);
});
test('append requires an own plain record rather than primitive array inherited or class values',async()=>{
  class Record {constructor(){Object.assign(this,RECORD);}}
  for(const value of [null,undefined,1,'record',true,1n,Symbol('record'),[],()=>{},new Date(AT),new Record(),Object.create(RECORD)])await badAppendInput(value);
});
test('append record requires each exact field and excludes extra hidden and symbol fields',async()=>{
  for(const key of RECORD_FIELDS){const record={...RECORD};delete record[key];await badAppendInput(record);}
  for(const key of ['password','token','revokedAt',Symbol('extra')])for(const enumerable of [true,false]) {
    const record={...RECORD};Object.defineProperty(record,key,{value:key==='password'?PASSWORD:TOKEN,enumerable});await badAppendInput(record);
  }
});
test('append record field getters reject without being invoked',async()=>{
  let reads=0;
  for(const key of RECORD_FIELDS){const record={...RECORD};Object.defineProperty(record,key,{get(){reads++;throw new Error('private input accessor');},enumerable:true});await badAppendInput(record);}
  assert.equal(reads,0);
});
test('append checks both identifiers exactly without coercion',async()=>{
  for(const key of ['id','ownerId'])for(const value of ['',null,undefined,42,true,'x'.repeat(101),'bad id','bad/id','x\n',new String('owner_a')])await badAppendInput({...RECORD,[key]:value});
});
test('append digest requires exactly lowercase 64 hex characters',async()=>{
  for(const tokenDigest of [null,undefined,0,{},new String(DIGEST),'',DIGEST.toUpperCase(),'g'.repeat(64),'a'.repeat(63),'a'.repeat(65),DIGEST+'\n'])await badAppendInput({...RECORD,tokenDigest});
});
test('append times require safe integer milliseconds in the inclusive Date range',async()=>{
  for(const key of ['createdAt','expiresAt'])for(const value of [null,undefined,'1',true,1n,new Date(AT),NaN,Infinity,-Infinity,0.5,MAX_DATE+1,-MAX_DATE-1,Number.MAX_SAFE_INTEGER,Number.MIN_SAFE_INTEGER])await badAppendInput({...RECORD,[key]:value});
});
test('append rejects equal reversed and negative duration before query',async()=>{
  for(const [createdAt,expiresAt] of [[AT,AT],[AT,AT-1],[1,0],[0,-1],[-1,-2]])await badAppendInput({...RECORD,createdAt,expiresAt});
});
test('append expected password hash requires a nonempty string of at most 512 characters',async()=>{
  for(const value of [null,undefined,'',0,true,1n,Symbol('hash'),{},[],new String(HASH),'h'.repeat(513)])await badAppendInput(RECORD,value);
});
test('append accepts maximum expected hash length without persisting extra fields',async()=>{
  const hash='h'.repeat(512),f=fixture({rows:[]});assert.equal(await f.repository.appendIfCredentialMatches(RECORD,hash),false);
  assert.equal(f.calls[0].values[5],hash);assert.equal(f.calls[0].text,INSERT_SQL);assert.equal(f.calls[0].values.length,6);
});
test('input prototype key descriptor and revoked proxy failures all map to fixed 500 before query',async()=>{
  const detail=new Error('private record trap');
  for(const handler of [{getPrototypeOf(){throw detail;}},{ownKeys(){throw detail;}},{getOwnPropertyDescriptor(){throw detail;}}])await badAppendInput(new Proxy({...RECORD},handler));
  const r=Proxy.revocable({...RECORD},{});r.revoke();await badAppendInput(r.proxy);
});
test('bad append inputs do not read the database query getter',async()=>{
  let reads=0;const repository=createPgSessionIssuanceRepository({get query(){reads++;throw new Error('private query getter');}});
  await assert.rejects(()=>repository.appendIfCredentialMatches({...RECORD,expiresAt:AT},HASH),fixedInternal);
  await assert.rejects(()=>repository.appendIfCredentialMatches(RECORD,''),fixedInternal);assert.equal(reads,0);
});

// Hostile database result shapes are parsed separately from database failures.
test('both methods reject invalid top level results and absent inherited or invalid rows',async()=>{
  for(const mode of ['credential','append']) {
    for(const result of [null,undefined,1,'result',true,[],()=>{},{},Object.create({rows:[]}),{rows:null},{rows:{}},{rows:'rows'},{rows:new Uint8Array(0)}])await badResult(mode,result);
  }
});
test('rows accessors and array item accessors reject without executing getters',async()=>{
  let reads=0;
  for(const mode of ['credential','append']) {
    const result={};Object.defineProperty(result,'rows',{get(){reads++;throw new Error('private rows getter');}});await badResult(mode,result);
    const rows=[];Object.defineProperty(rows,'0',{get(){reads++;throw new Error('private index getter');}});await badResult(mode,{rows});
  }
  assert.equal(reads,0);
});
test('two rows sparse arrays and own null or undefined rows are fixed errors not misses',async()=>{
  for(const mode of ['credential','append']) {
    const row=mode==='credential'?freshCredential():freshSession();
    for(const rows of [[row,row],new Array(1),[null],[undefined]])await badResult(mode,{rows});
  }
});
test('inherited array index never supplies a result row',async()=>{
  for(const mode of ['credential','append']) {
    const rows=new Array(1),prototype=Object.create(Array.prototype);Object.defineProperty(prototype,'0',{value:mode==='credential'?freshCredential():freshSession()});
    Object.setPrototypeOf(rows,prototype);await badResult(mode,{rows});
  }
});
test('result descriptor and rows length or index descriptor traps are normalized',async()=>{
  const detail=new Error('private descriptor trap');
  for(const mode of ['credential','append']) {
    const row=mode==='credential'?freshCredential():freshSession();
    await badResult(mode,new Proxy({rows:[row]},{getOwnPropertyDescriptor(){throw detail;}}));
    for(const field of ['length','0'])await badResult(mode,{rows:new Proxy([row],{getOwnPropertyDescriptor(object,key){if(key===field)throw detail;return Reflect.getOwnPropertyDescriptor(object,key);}})});
  }
});
test('fulfilled top level revoked result proxies reach parsing rather than query rejection',async()=>{
  for(const mode of ['credential','append']) {
    const r=Proxy.revocable({rows:[mode==='credential'?freshCredential():freshSession()]},{});
    const promise=Promise.resolve(r.proxy);r.revoke();await badResultPromise(mode,promise);
  }
});
test('revoked rows and row proxies are contained by both result parsers',async()=>{
  for(const mode of ['credential','append']) {
    const row=mode==='credential'?freshCredential():freshSession(),rows=Proxy.revocable([row],{}),item=Proxy.revocable(row,{});
    rows.revoke();item.revoke();await badResult(mode,{rows:rows.proxy});await badResult(mode,{rows:[item.proxy]});
  }
});
test('both parsers require plain or null prototype rows',async()=>{
  class Row {constructor(value){Object.assign(this,value);}}
  for(const mode of ['credential','append']) {
    const row=mode==='credential'?freshCredential():freshSession();
    for(const value of [0,'row',true,[],()=>{},new Date(AT),new Row(row),Object.create(row)])await badResult(mode,{rows:[value]});
  }
});
test('each required returned field is own data and missing fields fail',async()=>{
  for(const mode of ['credential','append'])for(const key of mode==='credential'?CREDENTIAL_FIELDS:RETURNED_FIELDS) {
    const row=mode==='credential'?freshCredential():freshSession();delete row[key];await badResult(mode,{rows:[row]});
  }
});
test('each returned field getter is rejected without access',async()=>{
  let reads=0;
  for(const mode of ['credential','append'])for(const key of mode==='credential'?CREDENTIAL_FIELDS:RETURNED_FIELDS) {
    const row=mode==='credential'?freshCredential():freshSession();Object.defineProperty(row,key,{get(){reads++;throw new Error('private row getter');},enumerable:true});await badResult(mode,{rows:[row]});
  }
  assert.equal(reads,0);
});
test('extra enumerable hidden and symbol row fields reject in both parsers',async()=>{
  for(const mode of ['credential','append'])for(const key of ['extra',Symbol('extra')])for(const enumerable of [true,false]) {
    const row=mode==='credential'?freshCredential():freshSession();Object.defineProperty(row,key,{value:'private extra',enumerable});await badResult(mode,{rows:[row]});
  }
});
test('row prototype key and descriptor traps use fixed errors',async()=>{
  const detail=new Error('private row trap');
  for(const mode of ['credential','append'])for(const handler of [{getPrototypeOf(){throw detail;}},{ownKeys(){throw detail;}},{getOwnPropertyDescriptor(){throw detail;}}]) {
    await badResult(mode,{rows:[new Proxy(mode==='credential'?freshCredential():freshSession(),handler)]});
  }
});
test('credential returned id must match the requested owner exactly',async()=>{
  for(const id of ['owner_b','',null,1,new String(RECORD.ownerId)])await badResult('credential',{rows:[{...freshCredential(),id}]});
});
test('credential returned hash is a bounded nonempty primitive string',async()=>{
  for(const passwordHash of ['',null,undefined,1,true,{},new String(HASH),'h'.repeat(513)])await badResult('credential',{rows:[{...freshCredential(),passwordHash}]});
});
test('credential disabledAt accepts only null or intrinsic valid Date',async()=>{
  for(const disabledAt of [undefined,AT,String(AT),new Date(AT).toISOString(),false,{},new Date(NaN),new Date(MAX_DATE+1),Object.create(Date.prototype),new Proxy(new Date(AT),{})])await badResult('credential',{rows:[{...freshCredential(),disabledAt}]});
});
test('append returned identity digest owner timestamps and null revocation exactly match captured input',async()=>{
  for(const [key,value] of [['id','session_b'],['ownerId','owner_b'],['tokenDigest','b'.repeat(64)],['id',null],['ownerId',1],['tokenDigest',DIGEST.toUpperCase()],['createdAt',new Date(AT-1)],['expiresAt',new Date(AT+60001)],['revokedAt',undefined],['revokedAt',new Date(AT)]]) {
    await badResult('append',{rows:[{...freshSession(),[key]:value}]});
  }
});
test('append returned time fields reject numbers strings invalid Dates and forged Date objects',async()=>{
  for(const key of ['createdAt','expiresAt'])for(const value of [null,undefined,AT,String(AT),new Date(AT).toISOString(),{},new Date(NaN),new Date(MAX_DATE+1),Object.create(Date.prototype),new Proxy(new Date(AT),{})])await badResult('append',{rows:[{...freshSession(),[key]:value}]});
});
test('Date getTime valueOf and primitive conversion overrides are ignored for every timestamp',async()=>{
  let reads=0;
  const date=at=>{const value=new Date(at);for(const key of ['getTime','valueOf',Symbol.toPrimitive])Object.defineProperty(value,key,{get(){reads++;throw new Error('private Date override');}});return value;};
  const read=fixture({rows:[{...freshCredential(),disabledAt:date(AT)}]});assert.equal((await read.repository.findCredentialByUserId(RECORD.ownerId)).disabledAt,AT);
  const append=fixture({rows:[{...freshSession(),createdAt:date(AT),expiresAt:date(AT+60000)}]});assert.equal(await append.repository.appendIfCredentialMatches(RECORD,HASH),true);assert.equal(reads,0);
});
test('Date invalid subclasses and revoked Date proxies cannot forge intrinsic timestamps',async()=>{
  class InvalidDate extends Date {constructor(){super(NaN);}getTime(){return AT;}valueOf(){return AT;}}
  for(const value of [new InvalidDate(),Object.create(Date.prototype)]) {
    await badResult('credential',{rows:[{...freshCredential(),disabledAt:value}]});
    await badResult('append',{rows:[{...freshSession(),createdAt:value}]});
  }
  const r=Proxy.revocable(new Date(AT),{});r.revoke();await badResult('credential',{rows:[{...freshCredential(),disabledAt:r.proxy}]});await badResult('append',{rows:[{...freshSession(),createdAt:r.proxy}]});
});
test('append captures record scalar fields before a query can mutate the original record',async()=>{
  const record={...RECORD};let calls=0;
  const repository=createPgSessionIssuanceRepository({query(text,values){calls++;assert.equal(text,INSERT_SQL);assert.deepEqual(values,[RECORD.id,RECORD.ownerId,DIGEST,new Date(AT).toISOString(),new Date(AT+60000).toISOString(),HASH]);Object.assign(record,{id:'session_b',ownerId:'owner_b',tokenDigest:'b'.repeat(64),createdAt:0,expiresAt:1});return Promise.resolve({rows:[freshSession()]});}});
  assert.equal(await repository.appendIfCredentialMatches(record,HASH),true);assert.equal(calls,1);
});
test('query rejections preserve exact error identity for both operations without retry',async()=>{
  const detail=new Error('private query failure '+HASH);
  for(const mode of ['credential','append']) {
    let calls=0;const repository=createPgSessionIssuanceRepository({query(){calls++;return Promise.reject(detail);}});
    await assert.rejects(()=>invoke(repository,mode),error=>error===detail);assert.equal(calls,1);
    assert.equal(JSON.stringify(errorEnvelope(detail,'query_fixture')).includes(HASH),false);
  }
});
test('synchronous query throws preserve exact identity for both operations without retry',async()=>{
  const detail=new Error('private synchronous query failure');
  for(const mode of ['credential','append']) {
    let calls=0;const repository=createPgSessionIssuanceRepository({query(){calls++;throw detail;}});
    await assert.rejects(()=>invoke(repository,mode),error=>error===detail);assert.equal(calls,1);
  }
});
test('query capability getter errors propagate unchanged after valid input',async()=>{
  const detail=new Error('private query getter');
  for(const mode of ['credential','append']) {
    let reads=0;const repository=createPgSessionIssuanceRepository({get query(){reads++;throw detail;}});
    await assert.rejects(()=>invoke(repository,mode),error=>error===detail);assert.equal(reads,1);
  }
});
