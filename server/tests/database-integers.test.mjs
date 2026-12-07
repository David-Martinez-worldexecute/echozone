import test from 'node:test';
import assert from 'node:assert/strict';
import {DomainError, errorEnvelope} from '../src/core/errors.ts';
import {
  toDatabaseAnalysisVersion,
  fromDatabaseAnalysisVersion,
  toDatabaseSequence,
  fromDatabaseSequence
} from '../src/database/integers.ts';

// Synthetic fixtures only. Expectations come from PHASE5_INTEGER_BOUNDARY_SCOPE.md,
// not from the implementation. Freeze this file before the parent runs it.
// node --check parses this file without executing its imports or tests.
const MAX_NUMBER = 9007199254740991;
const MAX_BIGINT = 9007199254740991n;
const REQUEST_ID = 'database-integers-test';
const PRIVATE_MARKER = 'SYNTHETIC_INTEGER_PRIVATE_INPUT';
const ERRORS = {
  INPUT_INVALID: {status:422,message:'请求数据不完整。'},
  INTERNAL_ERROR: {status:500,message:'服务暂时未完成请求。'}
};
const CONVERSIONS = [
  {name:'toDatabaseAnalysisVersion',convert:toDatabaseAnalysisVersion,code:'INPUT_INVALID'},
  {name:'fromDatabaseAnalysisVersion',convert:fromDatabaseAnalysisVersion,code:'INTERNAL_ERROR'},
  {name:'toDatabaseSequence',convert:toDatabaseSequence,code:'INPUT_INVALID'},
  {name:'fromDatabaseSequence',convert:fromDatabaseSequence,code:'INTERNAL_ERROR'}
];

function rejected(convert,value,code){
  let caught;
  assert.throws(()=>convert(value),error=>{
    caught=error;
    return error instanceof DomainError && error.code===code;
  });
  assert.equal(caught.name,'DomainError');
  assert.equal(caught.status,ERRORS[code].status);
  assert.equal(caught.message,ERRORS[code].message);
  const mapped=errorEnvelope(caught,REQUEST_ID);
  assert.deepEqual(mapped,{
    status:ERRORS[code].status,
    body:{success:false,data:null,error:{code,message:ERRORS[code].message},requestId:REQUEST_ID}
  });
  assert.equal(String(caught),'DomainError: '+ERRORS[code].message);
  assert.equal(JSON.stringify(mapped).includes(PRIVATE_MARKER),false);
  assert.equal(JSON.stringify(caught).includes(PRIVATE_MARKER),false);
  return caught;
}

// Each expected number/bigint pair is written independently. In particular, do
// not derive expected bigint values by first passing through an unsafe number.
const POSITIVE_PAIRS = [
  ['one',1,1n],
  ['two',2,2n],
  ['integer_max_minus_one',2147483646,2147483646n],
  ['integer_max',2147483647,2147483647n],
  ['integer_max_plus_one',2147483648,2147483648n],
  ['uint32_max',4294967295,4294967295n],
  ['uint32_max_plus_one',4294967296,4294967296n],
  ['two_power_40_minus_one',1099511627775,1099511627775n],
  ['two_power_40',1099511627776,1099511627776n],
  ['two_power_48_plus_one',281474976710657,281474976710657n],
  ['max_safe_minus_two',9007199254740989,9007199254740989n],
  ['max_safe_minus_one',9007199254740990,9007199254740990n],
  ['max_safe',9007199254740991,9007199254740991n]
];
const VERSION_PAIRS = [['zero',0,0n],['negative_zero',-0,0n],...POSITIVE_PAIRS];
const TO_FUNCTIONS = [
  ['toDatabaseAnalysisVersion',toDatabaseAnalysisVersion,VERSION_PAIRS],
  ['toDatabaseSequence',toDatabaseSequence,POSITIVE_PAIRS]
];
const FROM_FUNCTIONS = [
  ['fromDatabaseAnalysisVersion',fromDatabaseAnalysisVersion,[['zero',0,0n],...POSITIVE_PAIRS]],
  ['fromDatabaseSequence',fromDatabaseSequence,POSITIVE_PAIRS]
];

for(const [name,convert,pairs] of TO_FUNCTIONS){
  for(const [label,input,expected] of pairs)test(name+' accepts primitive number '+label,()=>{
    const actual=convert(input);
    assert.equal(typeof actual,'bigint');
    assert.strictEqual(actual,expected);
  });
}
for(const [name,convert,pairs] of FROM_FUNCTIONS){
  for(const [label,expected,input] of pairs)test(name+' accepts primitive bigint '+label,()=>{
    const actual=convert(input);
    assert.equal(typeof actual,'number');
    assert.strictEqual(actual,expected);
    assert.equal(Number.isSafeInteger(actual),true);
    assert.equal(Object.is(actual,-0),false);
  });
}

test('version negative zero normalizes through bigint to positive zero',()=>{
  assert.equal(Object.is(-0,0),false);
  const stored=toDatabaseAnalysisVersion(-0);
  assert.strictEqual(stored,0n);
  assert.equal(typeof stored,'bigint');
  const restored=fromDatabaseAnalysisVersion(stored);
  assert.equal(typeof restored,'number');
  assert.equal(Object.is(restored,0),true);
  assert.equal(Object.is(restored,-0),false);
});
for(const [label,value] of [['zero',0],['negative_zero',-0]])test('sequence number '+label+' is below its first valid value',()=>{
  rejected(toDatabaseSequence,value,'INPUT_INVALID');
});
test('sequence bigint zero is below its first valid value',()=>{
  rejected(fromDatabaseSequence,0n,'INTERNAL_ERROR');
});

const INVALID_NUMBERS = [
  ['negative_one',-1],
  ['negative_integer_max',-2147483647],
  ['negative_integer_max_minus_one',-2147483648],
  ['negative_max_safe',-9007199254740991],
  ['negative_subnormal',-Number.MIN_VALUE],
  ['positive_subnormal',Number.MIN_VALUE],
  ['fraction_below_one',0.5],
  ['positive_fraction',1.25],
  ['negative_fraction',-1.25],
  ['fraction_at_integer_edge',2147483647.5],
  ['fraction_beyond_integer_edge',2147483648.5],
  ['nan',NaN],
  ['positive_infinity',Infinity],
  ['negative_infinity',-Infinity],
  ['max_safe_plus_one',9007199254740992],
  ['two_power_53_plus_two',9007199254740994],
  ['large_finite',1e100],
  ['max_finite',Number.MAX_VALUE]
];
for(const [name,convert] of TO_FUNCTIONS){
  for(const [label,value] of INVALID_NUMBERS)test(name+' rejects invalid number '+label+' with fixed 422',()=>{
    rejected(convert,value,'INPUT_INVALID');
  });
}

// The database boundary must compare these bigint values before converting to
// number. MAX_SAFE+1 and MAX_SAFE+2 are distinct exact fixtures, not rounded inputs.
const INVALID_DATABASE_BIGINTS = [
  ['negative_one',-1n],
  ['negative_integer_edge',-2147483648n],
  ['negative_max_safe',-9007199254740991n],
  ['negative_beyond_max_safe',-9007199254740992n],
  ['max_safe_plus_one',9007199254740992n],
  ['max_safe_plus_two',9007199254740993n],
  ['signed_bigint_max',9223372036854775807n],
  ['signed_bigint_max_plus_one',9223372036854775808n],
  ['very_large_positive',340282366920938463463374607431768211455n],
  ['very_large_negative',-340282366920938463463374607431768211455n]
];
for(const [name,convert] of FROM_FUNCTIONS){
  for(const [label,value] of INVALID_DATABASE_BIGINTS)test(name+' rejects invalid bigint '+label+' with fixed 500',()=>{
    rejected(convert,value,'INTERNAL_ERROR');
  });
}

const COMMON_WRONG_TYPES = [
  ['undefined',()=>undefined],
  ['null',()=>null],
  ['false',()=>false],
  ['true',()=>true],
  ['empty_text',()=>''],
  ['zero_text',()=>'0'],
  ['one_text',()=>'1'],
  ['whitespace_number_text',()=>' 1 '],
  ['integer_edge_text',()=>'2147483648'],
  ['max_safe_text',()=>'9007199254740991'],
  ['private_text',()=>PRIVATE_MARKER],
  ['symbol',()=>Symbol(PRIVATE_MARKER)],
  ['empty_array',()=>[]],
  ['numeric_array',()=>[1]],
  ['bigint_array',()=>[1n]],
  ['plain_object',()=>({value:1,privateText:PRIVATE_MARKER})],
  ['null_prototype_object',()=>Object.create(null)],
  ['boxed_number',()=>new Number(1)],
  ['boxed_zero',()=>new Number(0)],
  ['boxed_bigint',()=>Object(1n)],
  ['boxed_string',()=>new String('1')],
  ['boxed_boolean',()=>new Boolean(false)],
  ['date',()=>new Date(0)],
  ['function',()=>function syntheticInteger(){return 1;}],
  ['map',()=>new Map([['value',1]])],
  ['set',()=>new Set([1])],
  ['regexp',()=>/1/],
  ['typed_array',()=>new Uint8Array([1])],
  ['buffer',()=>Buffer.from([1])],
  ['promise',()=>Promise.resolve(1)]
];
for(const {name,convert,code} of CONVERSIONS){
  for(const [label,factory] of COMMON_WRONG_TYPES)test(name+' rejects '+label+' without disclosing input',()=>{
    rejected(convert,factory(),code);
  });
}

const WRONG_TO_BIGINTS = [
  ['zero',0n],['one',1n],['integer_max',2147483647n],
  ['integer_max_plus_one',2147483648n],['max_safe_minus_one',9007199254740990n],
  ['max_safe',9007199254740991n],['max_safe_plus_one',9007199254740992n],
  ['max_safe_plus_two',9007199254740993n],['negative',-1n]
];
for(const [name,convert] of TO_FUNCTIONS){
  for(const [label,value] of WRONG_TO_BIGINTS)test(name+' rejects primitive bigint '+label+' instead of accepting a second input type',()=>{
    rejected(convert,value,'INPUT_INVALID');
  });
}
const WRONG_FROM_NUMBERS = [
  ['zero',0],['negative_zero',-0],['one',1],['integer_max',2147483647],
  ['integer_max_plus_one',2147483648],['max_safe_minus_one',9007199254740990],
  ['max_safe',9007199254740991],['max_safe_plus_one',9007199254740992],
  ['fraction',1.5],['negative',-1],['nan',NaN],
  ['positive_infinity',Infinity],['negative_infinity',-Infinity]
];
for(const [name,convert] of FROM_FUNCTIONS){
  for(const [label,value] of WRONG_FROM_NUMBERS)test(name+' rejects primitive number '+label+' instead of accepting a second input type',()=>{
    rejected(convert,value,'INTERNAL_ERROR');
  });
}

function coercionFixture(kind){
  const calls={toPrimitive:0,valueOf:0,toString:0};
  const sentinel=new Error(PRIVATE_MARKER);
  let value;
  if(kind==='primitive_method')value={
    [Symbol.toPrimitive](){calls.toPrimitive++;return 1;},
    valueOf(){calls.valueOf++;return 1;},
    toString(){calls.toString++;return '1';}
  };
  if(kind==='primitive_throw')value={
    [Symbol.toPrimitive](){calls.toPrimitive++;throw sentinel;},
    valueOf(){calls.valueOf++;throw sentinel;},
    toString(){calls.toString++;throw sentinel;}
  };
  if(kind==='value_of')value={valueOf(){calls.valueOf++;return 1;}};
  if(kind==='string_only')value={valueOf(){calls.valueOf++;return {};},toString(){calls.toString++;return '1';}};
  if(kind==='accessors'){
    value={privateText:PRIVATE_MARKER};
    for(const [key,counter] of [[Symbol.toPrimitive,'toPrimitive'],['valueOf','valueOf'],['toString','toString']]){
      Object.defineProperty(value,key,{configurable:true,get(){calls[counter]++;throw sentinel;}});
    }
  }
  if(kind==='boxed_override'){
    value=new Number(1);
    value[Symbol.toPrimitive]=()=>{calls.toPrimitive++;return 1;};
    value.valueOf=()=>{calls.valueOf++;return 1;};
    value.toString=()=>{calls.toString++;return '1';};
  }
  return {value,calls,sentinel};
}
for(const {name,convert,code} of CONVERSIONS){
  for(const kind of ['primitive_method','primitive_throw','value_of','string_only','accessors','boxed_override'])test(name+' never coerces or inspects conversion hook '+kind,()=>{
    const {value,calls,sentinel}=coercionFixture(kind);
    const before=Object.getOwnPropertyDescriptors(value);
    const caught=rejected(convert,value,code);
    assert.notStrictEqual(caught,sentinel);
    assert.deepEqual(calls,{toPrimitive:0,valueOf:0,toString:0});
    assert.deepEqual(Object.getOwnPropertyDescriptors(value),before);
  });
  test(name+' rejects frozen input without mutating it',()=>{
    const value=Object.freeze({value:1,privateText:PRIVATE_MARKER});
    const before=Object.getOwnPropertyDescriptors(value);
    rejected(convert,value,code);
    assert.deepEqual(Object.getOwnPropertyDescriptors(value),before);
    assert.equal(Object.isFrozen(value),true);
  });
  test(name+' rejects a revoked object proxy without reading it',()=>{
    const holder=Proxy.revocable({value:1},{});
    holder.revoke();
    rejected(convert,holder.proxy,code);
  });
}

const ROUND_TRIPS = [
  ['analysis',toDatabaseAnalysisVersion,fromDatabaseAnalysisVersion,VERSION_PAIRS],
  ['sequence',toDatabaseSequence,fromDatabaseSequence,POSITIVE_PAIRS]
];
for(const [name,toDatabase,fromDatabase,pairs] of ROUND_TRIPS){
  for(const [label,numberValue,bigintValue] of pairs)test(name+' deterministic two-way round trip '+label,()=>{
    const expectedNumber=label==='negative_zero'?0:numberValue;
    for(let repeat=0;repeat<4;repeat++){
      assert.strictEqual(toDatabase(numberValue),bigintValue);
      assert.strictEqual(fromDatabase(bigintValue),expectedNumber);
      const stored=toDatabase(numberValue);
      const restored=fromDatabase(stored);
      assert.equal(typeof stored,'bigint');
      assert.equal(typeof restored,'number');
      assert.strictEqual(restored,expectedNumber);
      assert.strictEqual(toDatabase(fromDatabase(bigintValue)),bigintValue);
    }
  });
}

test('fixed fixture limits retain exact bigint neighbours of MAX_SAFE',()=>{
  assert.strictEqual(MAX_NUMBER,Number.MAX_SAFE_INTEGER);
  assert.strictEqual(MAX_BIGINT,9007199254740991n);
  assert.strictEqual(MAX_BIGINT-1n,9007199254740990n);
  assert.strictEqual(MAX_BIGINT+1n,9007199254740992n);
  assert.strictEqual(MAX_BIGINT+2n,9007199254740993n);
  assert.notStrictEqual(MAX_BIGINT+1n,MAX_BIGINT+2n);
  assert.strictEqual(fromDatabaseAnalysisVersion(MAX_BIGINT-1n),9007199254740990);
  assert.strictEqual(fromDatabaseSequence(MAX_BIGINT-1n),9007199254740990);
  rejected(fromDatabaseAnalysisVersion,MAX_BIGINT+1n,'INTERNAL_ERROR');
  rejected(fromDatabaseAnalysisVersion,MAX_BIGINT+2n,'INTERNAL_ERROR');
  rejected(fromDatabaseSequence,MAX_BIGINT+1n,'INTERNAL_ERROR');
  rejected(fromDatabaseSequence,MAX_BIGINT+2n,'INTERNAL_ERROR');
});
