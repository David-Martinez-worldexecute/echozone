import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {DomainError, errorEnvelope} from '../src/core/errors.ts';
import {createSessionToken, digestSessionToken} from '../src/modules/auth/session-token.ts';
import {resolveSessionPrincipal} from '../src/modules/auth/session-principal.ts';

// Synthetic local fixtures only. Freeze before implementation acceptance.
// node --check parses this file without executing imports or tests.
const NOW = 1796515200000;
const TOKEN = 'A'.repeat(43);
const DIGEST = '0f007385b6f9d4b7eeb2748605afe1a984a0a3bfa3f014d09e2a784ce9e5cd1a';
const ROW_FIELDS = ['id','ownerId','tokenDigest','createdAt','expiresAt','revokedAt','owner'];
const fresh = () => ({id:'auth_session_a',ownerId:'owner_a',tokenDigest:DIGEST,createdAt:NOW-1000,expiresAt:NOW+1000,revokedAt:null,owner:{id:'owner_a',disabledAt:null}});
const hash = token => createHash('sha256').update(token,'utf8').digest('hex');
const code = expected => error => error instanceof DomainError && error.code===expected && error.status===(expected==='AUTH_REQUIRED'?401:500);
const denied = fn => assert.rejects(async()=>fn(),code('AUTH_REQUIRED'));
const internal = fn => assert.rejects(async()=>fn(),code('INTERNAL_ERROR'));
function memory(row){const calls=[];return {calls,reader:{async findByTokenDigest(...args){calls.push(args);return row;}}};}
function principal(value,row){
  assert.ok(value!==null&&typeof value==='object');assert.ok(Object.isFrozen(value));
  assert.deepEqual(Reflect.ownKeys(value).sort(),['kind','sessionId','userId']);
  assert.equal(value.kind,'authenticated');assert.equal(value.userId,row.ownerId);assert.equal(value.sessionId,row.id);
  for(const key of ['token','tokenDigest','owner','createdAt','expiresAt','revokedAt','passwordHash','row'])assert.equal(Object.hasOwn(value,key),false);
}
const descriptors = row => ({row:Object.getOwnPropertyDescriptors(row),owner:Object.getOwnPropertyDescriptors(row.owner)});

test('fixed token digest hashes token text rather than decoded bytes',()=>{
  assert.equal(Buffer.from(TOKEN,'base64url').length,32);assert.equal(hash(TOKEN),DIGEST);
  assert.equal(digestSessionToken(TOKEN),DIGEST);
  assert.notEqual(DIGEST,createHash('sha256').update(Buffer.alloc(32)).digest('hex'));
});
test('generated tokens are canonical 43-character base64url over 32 random bytes with lowercase text digest',()=>{
  for(let i=0;i<16;i++){
    const v=createSessionToken();assert.ok(v!==null&&typeof v==='object');
    assert.ok(typeof v.token==='string'&&v.token.length===43,'Generated length');
    assert.ok(/^[A-Za-z0-9_-]{43}$/.test(v.token),'Generated alphabet');
    const bytes=Buffer.from(v.token,'base64url');assert.ok(bytes.length===32&&bytes.toString('base64url')===v.token,'Canonical round trip');
    assert.ok(typeof v.tokenDigest==='string'&&/^[0-9a-f]{64}$/.test(v.tokenDigest),'Digest encoding');
    assert.ok(v.tokenDigest===hash(v.token),'Digest of token text');assert.ok(digestSessionToken(v.token)===v.tokenDigest);
  }
});
test('successive creations are distinct without printing generated credentials',()=>{
  const values=Array.from({length:16},()=>createSessionToken());
  assert.equal(new Set(values.map(v=>v.token)).size,values.length);assert.equal(new Set(values.map(v=>v.tokenDigest)).size,values.length);
});
for(const byte of [0,1,127,128,254,255])test('canonical synthetic byte pattern '+byte+' is accepted',()=>{
  const token=Buffer.alloc(32,byte).toString('base64url');assert.ok(digestSessionToken(token)===hash(token));
});
const badTokens=[
  ['undefined',undefined],['null',null],['zero',0],['number',123],['boolean',false],['bigint',0n],['symbol',Symbol('synthetic')],
  ['object',{}],['array',[]],['buffer',Buffer.alloc(32)],['boxed',new String(TOKEN)],['empty',''],['short','A'],
  ['length42','A'.repeat(42)],['length44','A'.repeat(44)],['huge','A'.repeat(262144)],['leading_space',' '+TOKEN],['trailing_space',TOKEN+' '],
  ['leading_newline','\n'+TOKEN],['trailing_newline',TOKEN+'\n'],['tab',TOKEN.slice(0,20)+'\t'+TOKEN.slice(21)],
  ['nul',TOKEN.slice(0,20)+'\0'+TOKEN.slice(21)],['unicode','界'.repeat(43)],['fullwidth','Ａ'.repeat(43)],['emoji','😀'.repeat(43)],
  ['padding',TOKEN+'='],['plus','A'.repeat(42)+'+'],['slash','A'.repeat(42)+'/'],['url_escape','A'.repeat(40)+'%3D'],
  ['tailB','A'.repeat(42)+'B'],['tailC','A'.repeat(42)+'C'],['tailD','A'.repeat(42)+'D']
];
for(const [label,token] of badTokens)test('invalid token '+label+' gives AUTH_REQUIRED without lookup or clock',async()=>{
  assert.throws(()=>digestSessionToken(token),code('AUTH_REQUIRED'));const m=memory(fresh());let clocks=0;
  await denied(()=>resolveSessionPrincipal(token,m.reader,()=>{clocks++;return NOW;}));assert.equal(m.calls.length,0);assert.equal(clocks,0);
});
test('unused base64url tail bits are rejected despite identical decoded bytes',()=>{
  for(const tail of ['B','C','D']){const token='A'.repeat(42)+tail;assert.ok(Buffer.from(token,'base64url').equals(Buffer.alloc(32)));assert.throws(()=>digestSessionToken(token),code('AUTH_REQUIRED'));}
});
test('credential objects are not coerced to strings',async()=>{
  let coercions=0;const token={toString(){coercions++;return TOKEN;},[Symbol.toPrimitive](){coercions++;return TOKEN;}};
  assert.throws(()=>digestSessionToken(token),code('AUTH_REQUIRED'));const m=memory(fresh());await denied(()=>resolveSessionPrincipal(token,m.reader,()=>NOW));assert.equal(coercions,0);assert.equal(m.calls.length,0);
});
test('valid session uses exactly one digest-only lookup and returns frozen minimal Principal',async()=>{
  const row=fresh(),m=memory(row);principal(await resolveSessionPrincipal(TOKEN,m.reader,()=>NOW),row);assert.deepEqual(m.calls,[[DIGEST]]);
});
for(const [label,rowNull,ownerNull] of [['row',true,false],['owner',false,true],['both',true,true]])test('null prototype data objects accepted: '+label,async()=>{
  let row=fresh();if(ownerNull)row.owner=Object.assign(Object.create(null),row.owner);if(rowNull)row=Object.assign(Object.create(null),row);
  principal(await resolveSessionPrincipal(TOKEN,memory(row).reader,()=>NOW),row);
});
test('extra data and extra getters are neither projected nor invoked',async()=>{
  const row=fresh();let reads=0;row.token='SYNTHETIC_EXTRA';row.passwordHash='SYNTHETIC_HASH';row.owner.notes={private:'SYNTHETIC_NOTE'};row[Symbol('extra')]='SYNTHETIC_SYMBOL';
  for(const target of [row,row.owner])Object.defineProperty(target,'unrelated',{enumerable:true,get(){reads++;throw new Error('synthetic extra accessor');}});
  principal(await resolveSessionPrincipal(TOKEN,memory(row).reader,()=>NOW),row);assert.equal(reads,0);
});
for(const [label,row] of [['undefined',undefined],['null',null],['false',false],['number',0],['text','synthetic'],['array',[]],['date',new Date(NOW)],['function',()=>fresh()]])test('non-data or absent session '+label+' gives AUTH_REQUIRED',async()=>{
  const m=memory(row);await denied(()=>resolveSessionPrincipal(TOKEN,m.reader,()=>NOW));assert.deepEqual(m.calls,[[DIGEST]]);
});
test('class-instance session is invalid despite own complete fields',async()=>{
  class SessionFixture{constructor(){Object.assign(this,fresh());}}
  await denied(()=>resolveSessionPrincipal(TOKEN,memory(new SessionFixture()).reader,()=>NOW));
});
test('inherited session record is invalid',async()=>await denied(()=>resolveSessionPrincipal(TOKEN,memory(Object.create(fresh())).reader,()=>NOW)));
for(const field of ROW_FIELDS){
  test('session field '+field+' must exist as own data',async()=>{const row=fresh();delete row[field];await denied(()=>resolveSessionPrincipal(TOKEN,memory(row).reader,()=>NOW));});
  test('session getter '+field+' is invalid and not executed',async()=>{
    const row=fresh(),value=row[field];let reads=0;Object.defineProperty(row,field,{configurable:true,enumerable:true,get(){reads++;return value;}});
    await denied(()=>resolveSessionPrincipal(TOKEN,memory(row).reader,()=>NOW));assert.equal(reads,0);
  });
  test('session field '+field+' may not be inherited',async()=>{
    const row=fresh(),value=row[field];delete row[field];Object.setPrototypeOf(row,{[field]:value});await denied(()=>resolveSessionPrincipal(TOKEN,memory(row).reader,()=>NOW));
  });
}
for(const field of ['id','disabledAt']){
  test('account field '+field+' must exist as own data',async()=>{const row=fresh();delete row.owner[field];await denied(()=>resolveSessionPrincipal(TOKEN,memory(row).reader,()=>NOW));});
  test('account getter '+field+' is invalid and not executed',async()=>{
    const row=fresh(),value=row.owner[field];let reads=0;Object.defineProperty(row.owner,field,{configurable:true,enumerable:true,get(){reads++;return value;}});
    await denied(()=>resolveSessionPrincipal(TOKEN,memory(row).reader,()=>NOW));assert.equal(reads,0);
  });
  test('account field '+field+' may not be inherited',async()=>{
    const row=fresh(),value=row.owner[field];delete row.owner[field];Object.setPrototypeOf(row.owner,{[field]:value});await denied(()=>resolveSessionPrincipal(TOKEN,memory(row).reader,()=>NOW));
  });
}
for(const [label,owner] of [['undefined',undefined],['null',null],['number',0],['text','synthetic'],['array',[]],['date',new Date(NOW)],['function',()=>({id:'owner_a',disabledAt:null})]])test('non-data account '+label+' is invalid',async()=>{
  const row=fresh();row.owner=owner;await denied(()=>resolveSessionPrincipal(TOKEN,memory(row).reader,()=>NOW));
});
test('account class instance is invalid',async()=>{
  class OwnerFixture{constructor(){this.id='owner_a';this.disabledAt=null;}}
  const row=fresh();row.owner=new OwnerFixture();await denied(()=>resolveSessionPrincipal(TOKEN,memory(row).reader,()=>NOW));
});
for(const [label,id] of [['empty',''],['number',0],['space','owner a'],['unicode','用户'],['slash','owner/a'],['newline','owner_a\n'],['long','a'.repeat(101)],['null',null]]){
  for(const field of ['id','ownerId','owner.id'])test('identifier '+field+' rejects '+label,async()=>{
    const row=fresh();if(field==='owner.id')row.owner.id=id;else row[field]=id;await denied(()=>resolveSessionPrincipal(TOKEN,memory(row).reader,()=>NOW));
  });
}
for(const id of ['0','a'.repeat(100),'__proto__','owner-valid_'])test('identifier allowed characters at length '+id.length+' remain valid',async()=>{
  const row=fresh();row.id=id;row.ownerId=id;row.owner.id=id;principal(await resolveSessionPrincipal(TOKEN,memory(row).reader,()=>NOW),row);
});
for(const [label,mutate] of [['account_mismatch',row=>{row.owner.id='owner_b';}],['owner_mismatch',row=>{row.ownerId='owner_b';}],['swapped_ids',row=>{row.ownerId=row.id;}]])test('ownership '+label+' is invalid',async()=>{
  const row=fresh();mutate(row);await denied(()=>resolveSessionPrincipal(TOKEN,memory(row).reader,()=>NOW));
});
const badDigests=[['undefined',undefined],['null',null],['number',0],['empty',''],['short',DIGEST.slice(1)],['long',DIGEST+'0'],['uppercase',DIGEST.toUpperCase()],['nonhex','g'.repeat(64)],['space',' '+DIGEST],['unicode','界'.repeat(64)],['same_length_wrong','f'.repeat(64)],['decoded_bytes_hash',createHash('sha256').update(Buffer.alloc(32)).digest('hex')]];
for(const [label,digest] of badDigests)test('stored digest '+label+' gives AUTH_REQUIRED',async()=>{
  const row=fresh();row.tokenDigest=digest;const m=memory(row);await denied(()=>resolveSessionPrincipal(TOKEN,m.reader,()=>NOW));assert.deepEqual(m.calls,[[DIGEST]]);
});
const nonNull=[['undefined',undefined],['false',false],['true',true],['zero',0],['timestamp',NOW],['empty',''],['null_string','null'],['date',new Date(NOW)],['object',{}],['array',[]]];
for(const [label,value] of nonNull){
  test('revokedAt must be exactly null: '+label,async()=>{const row=fresh();row.revokedAt=value;await denied(()=>resolveSessionPrincipal(TOKEN,memory(row).reader,()=>NOW));});
  test('disabledAt must be exactly null: '+label,async()=>{const row=fresh();row.owner.disabledAt=value;await denied(()=>resolveSessionPrincipal(TOKEN,memory(row).reader,()=>NOW));});
}
const badTimes=[['undefined',undefined],['null',null],['text',String(NOW)],['date',new Date(NOW)],['fraction',NOW+0.5],['nan',NaN],['infinity',Infinity],['negative_infinity',-Infinity],['unsafe',Number.MAX_SAFE_INTEGER+1],['bigint',BigInt(NOW)],['boolean',false]];
for(const field of ['createdAt','expiresAt'])for(const [label,value] of badTimes)test('session time '+field+' rejects '+label,async()=>{
  const row=fresh();row[field]=value;await denied(()=>resolveSessionPrincipal(TOKEN,memory(row).reader,()=>NOW));
});
for(const [label,createdAt,expiresAt,now] of [['future',NOW+1,NOW+1000,NOW],['exact_expiry',NOW-1000,NOW,NOW],['expired',NOW-1000,NOW-1,NOW],['equal_times',NOW,NOW,NOW],['reverse_interval',NOW+1,NOW-1,NOW]])test('lifetime excludes '+label,async()=>{
  const row=fresh();Object.assign(row,{createdAt,expiresAt});await denied(()=>resolveSessionPrincipal(TOKEN,memory(row).reader,()=>now));
});
for(const [label,createdAt,expiresAt,now] of [['at_creation',NOW,NOW+1,NOW],['before_expiry',NOW-1,NOW+1,NOW],['epoch_zero',-1,1,0],['negative_epoch',-3,-1,-2],['safe_integer_edge',Number.MAX_SAFE_INTEGER-2,Number.MAX_SAFE_INTEGER,Number.MAX_SAFE_INTEGER-1]])test('lifetime includes '+label,async()=>{
  const row=fresh();Object.assign(row,{createdAt,expiresAt});principal(await resolveSessionPrincipal(TOKEN,memory(row).reader,()=>now),row);
});
test('clock sampling follows completion of asynchronous lookup',async()=>{
  const row=fresh(),events=[];let release;const waiting=new Promise(resolve=>{release=resolve;});
  const reader={async findByTokenDigest(...args){assert.deepEqual(args,[DIGEST]);events.push('read-start');const value=await waiting;events.push('read-complete');return value;}};
  const pending=resolveSessionPrincipal(TOKEN,reader,()=>{events.push('clock');return NOW;});await Promise.resolve();
  try{assert.deepEqual(events,['read-start']);}finally{release(row);}
  principal(await pending,row);assert.ok(events.indexOf('clock')>events.indexOf('read-complete'));assert.equal(events.filter(e=>e==='read-start').length,1);
});
test('expiry reached while reader is pending is checked after that read',async()=>{
  const row=fresh();let now=row.expiresAt-1,release,calls=0;const waiting=new Promise(resolve=>{release=resolve;});
  const reader={async findByTokenDigest(){calls++;return waiting;}};
  const pending=resolveSessionPrincipal(TOKEN,reader,()=>now);await Promise.resolve();now=row.expiresAt;release(row);await denied(()=>pending);assert.equal(calls,1);
});
test('omitted clock defaults to current time',async()=>{
  const row=fresh(),now=Date.now();row.createdAt=now-60000;row.expiresAt=now+60000;principal(await resolveSessionPrincipal(TOKEN,memory(row).reader),row);
});
for(const [label,reader] of [['undefined',undefined],['null',null],['number',0],['text','synthetic'],['empty',{}],['null_method',{findByTokenDigest:null}],['number_method',{findByTokenDigest:1}],['string_method',{findByTokenDigest:'synthetic'}]])test('reader configuration '+label+' gives INTERNAL_ERROR',async()=>{
  await internal(()=>resolveSessionPrincipal(TOKEN,reader,()=>NOW));
});
for(const [label,clock] of [['null',null],['number',0],['text','synthetic'],['object',{}],['date',new Date(NOW)]])test('clock configuration '+label+' gives INTERNAL_ERROR',async()=>{
  await internal(()=>resolveSessionPrincipal(TOKEN,memory(fresh()).reader,clock));
});
for(const [label,value] of [...badTimes,['boxed',new Number(NOW)],['promise',Promise.resolve(NOW)]])test('clock result '+label+' gives INTERNAL_ERROR',async()=>{
  await internal(()=>resolveSessionPrincipal(TOKEN,memory(fresh()).reader,()=>value));
});
for(const [label,sentinel] of [['error',new Error('SYNTHETIC_READER_FAILURE')],['type_error',new TypeError('SYNTHETIC_READER_FAILURE')],['object',Object.freeze({message:'SYNTHETIC_READER_FAILURE'})],['primitive','SYNTHETIC_READER_FAILURE']])test('reader '+label+' failure propagates unchanged and maps to fixed 500',async()=>{
  let calls=0,clocks=0,caught;const reader={async findByTokenDigest(...args){calls++;assert.deepEqual(args,[DIGEST]);throw sentinel;}};
  try{await resolveSessionPrincipal(TOKEN,reader,()=>{clocks++;return NOW;});}catch(error){caught=error;}
  assert.strictEqual(caught,sentinel);assert.equal(calls,1);assert.equal(clocks,0);
  const result=errorEnvelope(caught,'auth-session-test');assert.equal(result.status,500);assert.equal(result.body.success,false);assert.equal(result.body.data,null);assert.equal(result.body.error.code,'INTERNAL_ERROR');assert.equal(JSON.stringify(result).includes('SYNTHETIC_READER'),false);
});
test('invalid sessions use fixed 401 envelopes without token or row content',async()=>{
  const row=fresh();row.tokenDigest='f'.repeat(64);row.privateText='SYNTHETIC_PRIVATE_ROW';
  for(const value of [null,row]){let caught;try{await resolveSessionPrincipal(TOKEN,memory(value).reader,()=>NOW);}catch(error){caught=error;}
    assert.ok(code('AUTH_REQUIRED')(caught));const result=errorEnvelope(caught,'auth-session-test');assert.equal(result.status,401);assert.equal(result.body.error.code,'AUTH_REQUIRED');
    for(const secret of [TOKEN,DIGEST,'SYNTHETIC_PRIVATE_ROW'])assert.equal(JSON.stringify(result).includes(secret),false);
  }
});
test('repeated resolution is deterministic and changes no row, owner or reader data',async()=>{
  const row=fresh(),before=descriptors(row),m=memory(row),readerBefore=Object.getOwnPropertyDescriptors(m.reader);
  for(let i=0;i<3;i++)principal(await resolveSessionPrincipal(TOKEN,m.reader,()=>NOW),row);
  assert.equal(m.calls.length,3);assert.ok(m.calls.every(args=>args.length===1&&args[0]===DIGEST));assert.deepEqual(descriptors(row),before);assert.deepEqual(Object.getOwnPropertyDescriptors(m.reader),readerBefore);
  assert.equal(Object.isFrozen(row),false);assert.equal(Object.isFrozen(row.owner),false);
});
test('frozen input row and account are usable without mutation',async()=>{
  const row=fresh();Object.freeze(row.owner);Object.freeze(row);const before=descriptors(row);principal(await resolveSessionPrincipal(TOKEN,memory(row).reader,()=>NOW),row);assert.deepEqual(descriptors(row),before);
});
test('invalid rows are also left unchanged',async()=>{
  const row=fresh();row.owner.id='owner_b';const before=descriptors(row);await denied(()=>resolveSessionPrincipal(TOKEN,memory(row).reader,()=>NOW));assert.deepEqual(descriptors(row),before);
});
