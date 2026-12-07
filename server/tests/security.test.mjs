import test, {before} from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {syncBuiltinESMExports} from 'node:module';
import {hashPassword, verifyPassword} from '../src/modules/auth/password.ts';
import {evidenceValid} from '../src/modules/safety/evidence.ts';
import {DomainError} from '../src/core/errors.ts';

// Synthetic fixtures stay in memory; assertions never print passwords or encodings.
const PASSWORD = 'synthetic fixture phrase';
const PREFIX = '$scrypt$v1-utf16le$N=32768,r=8,p=3,maxmem=67108864$';
const PARAMS = {N: 32768, r: 8, p: 3, maxmem: 67108864};
let encoded;
before(async () => {encoded = await hashPassword(PASSWORD);});

function parts(value) {return value.slice(PREFIX.length).split('$');}
function alteredByte(value) {
  const buffer = Buffer.from(value, 'base64url');
  buffer[0] ^= 1;
  return buffer.toString('base64url');
}
function noncanonical(value) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  const last = alphabet.indexOf(value.at(-1));
  return value.slice(0, -1) + alphabet[last + 1];
}
function malformedEncodings() {
  const [salt, key] = parts(encoded);
  return [
    '', 'not-an-encoding', encoded.slice(1), encoded + 'x', encoded + '\n',
    encoded.replace('scrypt', 'argon2'), encoded.replace('v1-utf16le', 'v2-utf16le'),
    encoded.replace('N=32768', 'N=32769'), encoded.replace('N=32768', 'N=99999'),
    encoded.replace('N=32768', 'N=1073741824'), encoded.replace('N=32768', 'N=032768'),
    encoded.replace('r=8', 'r=9'), encoded.replace('r=8', 'r=999999999'),
    encoded.replace('p=3', 'p=4'), encoded.replace('p=3', 'p=999999999'),
    encoded.replace('maxmem=67108864', 'maxmem=67108865'),
    encoded.replace('maxmem=67108864', 'maxmem=9007199254740991'),
    encoded.replace('N=32768,r=8', 'r=8,N=32768'),
    encoded.replace('r=8,p=3', 'r=8,r=8,p=3'),
    `${PREFIX}${salt}=$${key}`, `${PREFIX}${salt}$${key}=`,
    `${PREFIX}${salt.slice(1)}$${key}`, `${PREFIX}${salt}$${key.slice(1)}`,
    `${PREFIX}${salt + 'A'}$${key}`, `${PREFIX}${salt}$${key + 'A'}`,
    `${PREFIX}${'+' + salt.slice(1)}$${key}`, `${PREFIX}${salt}$${'/' + key.slice(1)}`,
    `${PREFIX}${salt}$${key.slice(0, -1)}\n`,
    `${PREFIX}${noncanonical(salt)}$${key}`, `${PREFIX}${salt}$${noncanonical(key)}`,
    `${PREFIX}${salt}${key}`, 'x'.repeat(100000),
    `${PREFIX}${salt}$${key}$extra`
  ];
}

function replaceBuiltin(t, name, replacement) {
  const original = crypto[name];
  t.mock.method(crypto, name, replacement(original));
  syncBuiltinESMExports();
  t.after(() => {t.mock.restoreAll(); syncBuiltinESMExports();});
}

test('password encoding has version, fixed costs and canonical fixed-size fields', () => {
  assert.ok(encoded.startsWith(PREFIX), 'versioned fixed header');
  const fields = parts(encoded);
  assert.equal(fields.length, 2);
  for (const [index, bytes, characters] of [[0, 16, 22], [1, 32, 43]]) {
    const field = fields[index];
    assert.ok(/^[A-Za-z0-9_-]+$/.test(field), 'base64url alphabet');
    assert.equal(field.length, characters);
    assert.equal(Buffer.from(field, 'base64url').length, bytes);
    assert.ok(Buffer.from(field, 'base64url').toString('base64url') === field, 'canonical field');
  }
});

test('independent random salt for the same password', async () => {
  const other = await hashPassword(PASSWORD);
  assert.ok(parts(other)[0] !== parts(encoded)[0], 'independent salts');
  assert.ok(other !== encoded, 'distinct encodings');
  assert.equal(await verifyPassword(PASSWORD, other), true);
});

test('correct password verifies and wrong password fails', async () => {
  assert.equal(await verifyPassword(PASSWORD, encoded), true);
  assert.equal(await verifyPassword('different fixture phrase', encoded), false);
});

test('canonical but tampered key fails', async () => {
  const [salt, key] = parts(encoded);
  assert.equal(await verifyPassword(PASSWORD, `${PREFIX}${salt}$${alteredByte(key)}`), false);
});

test('canonical but tampered salt fails', async () => {
  const [salt, key] = parts(encoded);
  assert.equal(await verifyPassword(PASSWORD, `${PREFIX}${alteredByte(salt)}$${key}`), false);
});

for (const [label, password] of [
  ['minimum UTF16 length', 'a'.repeat(8)],
  ['maximum UTF16 length', 'a'.repeat(1024)],
  ['spaces only', ' '.repeat(8)],
  ['surrounding spaces', '  fixture phrase  '],
  ['four supplementary characters count as eight units', '\u{1f600}'.repeat(4)],
  ['Chinese text', '这是合成测试的口令']
]) {
  test(`password accepts ${label}`, async () => {
    const result = await hashPassword(password);
    assert.equal(await verifyPassword(password, result), true);
  });
}

test('password preserves spaces and does not normalize Unicode', async () => {
  const spaced = '  fixture phrase  ';
  const composed = 'caf\u00e9 fixture';
  const decomposed = 'cafe\u0301 fixture';
  assert.equal(await verifyPassword(spaced.trim(), await hashPassword(spaced)), false);
  assert.equal(await verifyPassword(decomposed, await hashPassword(composed)), false);
});

test('password preserves distinct lone-surrogate code units', async () => {
  const original = 'fixture-\ud800';
  const result = await hashPassword(original);
  assert.equal(await verifyPassword(original, result), true);
  assert.equal(await verifyPassword('fixture-\ud801', result), false);
  assert.equal(await verifyPassword('fixture-\ufffd', result), false);
});

for (const [label, value] of [
  ['undefined', undefined], ['null', null], ['number', 12345678], ['boolean', true],
  ['array', ['abcdefgh']], ['object', {}], ['boxed string', new String('abcdefgh')],
  ['symbol', Symbol('fixture')], ['bigint', 12345678n], ['empty', ''],
  ['seven units', 'a'.repeat(7)], ['three emoji', '\u{1f600}'.repeat(3)],
  ['1025 units', 'a'.repeat(1025)], ['very long', 'a'.repeat(100000)]
]) {
  test(`invalid password ${label}: sanitized DomainError and false verify`, async () => {
    await assert.rejects(hashPassword(value), error => error instanceof DomainError && error.code === 'INPUT_INVALID' && error.status === 422);
    assert.equal(await verifyPassword(value, encoded), false);
  });
}

for (const [label, value] of [
  ['undefined', undefined], ['null', null], ['number', 1], ['boolean', false],
  ['array', []], ['object', {}], ['boxed', new String('fixture')], ['symbol', Symbol('fixture')]
]) {
  test(`invalid encoded type ${label} returns false`, async () => {
    assert.equal(await verifyPassword(PASSWORD, value), false);
  });
}

test('malformed fields, noncanonical base64url and arbitrary costs never invoke scrypt', async t => {
  let calls = 0;
  replaceBuiltin(t, 'scrypt', () => () => {calls += 1; throw new Error('Unexpected derivation.');});
  for (const value of malformedEncodings()) {
    assert.equal(await verifyPassword(PASSWORD, value), false);
  }
  assert.equal(calls, 0);
});

test('real async scrypt receives only fixed costs and equal-size timingSafeEqual verifies', async t => {
  let derivations = 0;
  let asynchronousCallbacks = 0;
  let comparisons = 0;
  replaceBuiltin(t, 'scrypt', original => function (password, salt, size, options, callback) {
    derivations += 1;
    assert.equal(Buffer.isBuffer(password), true);
    assert.equal(salt.length, 16);
    assert.equal(size, 32);
    assert.deepEqual(options, PARAMS);
    let returned = false;
    const result = original(password, salt, size, options, (error, key) => {
      if (returned) asynchronousCallbacks += 1;
      callback(error, key);
    });
    returned = true;
    return result;
  });
  replaceBuiltin(t, 'timingSafeEqual', original => function (actual, expected) {
    comparisons += 1;
    assert.equal(actual.length, 32);
    assert.equal(expected.length, 32);
    return original(actual, expected);
  });
  const result = await hashPassword(PASSWORD);
  assert.equal(await verifyPassword(PASSWORD, result), true);
  assert.equal(derivations, 2);
  assert.equal(asynchronousCallbacks, 2);
  assert.equal(comparisons, 1);
});

test('scrypt operational error gives false verification', async t => {
  replaceBuiltin(t, 'scrypt', () => (_password, _salt, _size, _options, callback) => {
    queueMicrotask(() => callback(new Error('Synthetic crypto failure.')));
  });
  assert.equal(await verifyPassword(PASSWORD, encoded), false);
});

test('synchronous crypto failure gives false verification', async t => {
  replaceBuiltin(t, 'scrypt', () => () => {throw new Error('Synthetic crypto failure.');});
  assert.equal(await verifyPassword(PASSWORD, encoded), false);
});

test('password inputs are never coerced or modified', async () => {
  const hostile = Object.freeze({toString() {throw new Error('Unexpected coercion.');}});
  await assert.rejects(hashPassword(hostile), error => error instanceof DomainError && error.code === 'INPUT_INVALID');
  assert.equal(await verifyPassword(hostile, encoded), false);
  assert.equal(await verifyPassword(PASSWORD, hostile), false);
  assert.equal(Object.isFrozen(hostile), true);
});

const source = Object.freeze({id: 'source-1', ownerId: 'owner-1', text: '甲😀乙中文。'});
function evidence(start = 0, end = source.text.length, quote = source.text.slice(start, end)) {
  return {sourceId: source.id, start, end, quote};
}

test('evidence accepts exact complete text, Chinese slices and complete emoji', () => {
  assert.equal(evidenceValid(source, evidence()), true);
  assert.equal(evidenceValid(source, evidence(4, 6, '中文')), true);
  assert.equal(evidenceValid(source, evidence(1, 3, '😀')), true);
  assert.equal(evidenceValid(source, evidence(3, 4, '乙')), true);
});

for (const [label, value] of [
  ['undefined', undefined], ['null', null], ['number', 1], ['array', []],
  ['string', 'source'], ['missing id', {text: 'text'}], ['empty id', {id: '', text: 'text'}],
  ['numeric id', {id: 1, text: 'text'}], ['missing text', {id: source.id}],
  ['empty text', {id: source.id, text: ''}], ['nonstring text', {id: source.id, text: []}]
]) {
  test(`evidence rejects invalid source ${label}`, () => {
    assert.equal(evidenceValid(value, evidence()), false);
  });
}

for (const [label, value] of [
  ['undefined', undefined], ['null', null], ['array', []], ['string', 'evidence'],
  ['empty object', {}], ['wrong source', {...evidence(), sourceId: 'other'}],
  ['numeric source', {...evidence(), sourceId: 1}], ['missing quote', {...evidence(), quote: undefined}],
  ['nonstring quote', {...evidence(), quote: ['text']}], ['wrong words', {...evidence(), quote: '甲乙'}],
  ['extra whitespace', {...evidence(), quote: source.text + ' '}]
]) {
  test(`evidence rejects invalid evidence ${label}`, () => {
    assert.equal(evidenceValid(source, value), false);
  });
}

for (const [label, start, end] of [
  ['negative', -1, 1], ['reversed', 3, 1], ['empty', 1, 1], ['end out of range', 0, 8],
  ['start out of range', 8, 9], ['fractional start', 0.5, 2], ['fractional end', 0, 1.5],
  ['string start', '0', 1], ['string end', 0, '1'], ['NaN', NaN, 2],
  ['infinite start', Infinity, 2], ['infinite end', 0, Infinity],
  ['unsafe', 0, Number.MAX_SAFE_INTEGER + 1], ['null start', null, 1]
]) {
  test(`evidence rejects interval ${label}`, () => {
    assert.equal(evidenceValid(source, {sourceId: source.id, start, end, quote: ''}), false);
  });
}

for (const [label, start, end] of [
  ['starts inside pair', 2, 4], ['ends inside pair', 0, 2],
  ['high surrogate only', 1, 2], ['low surrogate only', 2, 3]
]) {
  test(`evidence rejects ${label} even when quote equals slice`, () => {
    assert.equal(evidenceValid(source, evidence(start, end)), false);
  });
}

for (const [label, text] of [
  ['high at end', '原话\ud800'], ['low at start', '\udc00原话'],
  ['two highs', '\ud800\ud801'], ['two lows', '\udc00\udc01'],
  ['unpaired outside quote', '原话\ud800其余'], ['reversed pair', '\udc00\ud800']
]) {
  test(`evidence rejects ill-formed source ${label}`, () => {
    const value = {id: source.id, text};
    assert.equal(evidenceValid(value, {sourceId: source.id, start: 0, end: text.length, quote: text}), false);
    if (label === 'unpaired outside quote') {
      assert.equal(evidenceValid(value, {sourceId: source.id, start: 0, end: 2, quote: '原话'}), false);
    }
  });
}

test('evidence matches every possible UTF16 interval against independent codepoint boundaries', () => {
  const text = '甲😀乙🧑‍💻e\u0301终';
  const value = {id: source.id, text};
  const boundaries = new Set([0]);
  let offset = 0;
  for (const point of text) {offset += point.length; boundaries.add(offset);}
  for (let start = 0; start < text.length; start += 1) {
    for (let end = start + 1; end <= text.length; end += 1) {
      const actual = evidenceValid(value, {sourceId: source.id, start, end, quote: text.slice(start, end)});
      assert.equal(actual, boundaries.has(start) && boundaries.has(end));
    }
  }
});

test('evidence is literal and does not normalize Unicode or whitespace', () => {
  const value = {id: source.id, text: ' e\u0301 '};
  assert.equal(evidenceValid(value, {sourceId: source.id, start: 0, end: 4, quote: ' e\u0301 '}), true);
  assert.equal(evidenceValid(value, {sourceId: source.id, start: 1, end: 3, quote: '\u00e9'}), false);
});

test('evidence leaves both frozen inputs unchanged on success and failure', () => {
  const value = Object.freeze(evidence(1, 3, '😀'));
  const snapshot = structuredClone({source, evidence: value});
  assert.equal(evidenceValid(source, value), true);
  assert.equal(evidenceValid(source, Object.freeze({...value, quote: 'wrong'})), false);
  assert.deepEqual({source, evidence: value}, snapshot);
});

test('evidence returns false for throwing accessors and revoked proxies', () => {
  const getter = Object.defineProperty({}, 'id', {get() {throw new Error('Synthetic accessor.');}});
  assert.equal(evidenceValid(getter, evidence()), false);
  const {proxy, revoke} = Proxy.revocable({}, {});
  revoke();
  assert.equal(evidenceValid(proxy, evidence()), false);
});
