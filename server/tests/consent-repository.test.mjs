import test from 'node:test';
import assert from 'node:assert/strict';
import {DomainError, errorEnvelope} from '../src/core/errors.ts';
import {createPgConsentReader} from '../src/modules/consent/repository.ts';

// These are synthetic in-memory QueryPort results, not PostgreSQL/database validation.
// No SQL is executed and no driver, connection, listening port or application is started.
const NOW = 1796515200000;
const OWNER = 'owner_a';
const MAX = 9007199254740991n;
const FIELDS = ['id', 'ownerId', 'sequence', 'scope', 'granted', 'createdAt', 'revokedAt', 'expiresAt'];
const EXPECTED_SQL = `SELECT DISTINCT ON (c."scope")
  c."id" AS "id", c."owner_id" AS "ownerId", c."sequence" AS "sequence",
  c."scope" AS "scope", c."granted" AS "granted", c."created_at" AS "createdAt",
  c."revoked_at" AS "revokedAt", c."expires_at" AS "expiresAt"
FROM "consent_records" c WHERE c."owner_id"=$1
ORDER BY c."scope",c."sequence" DESC LIMIT 3`;
const normalizeSql = text => text.replace(/\s+/g, ' ').trim();
const fresh = (patch = {}) => ({
  id: 'consent_a', ownerId: OWNER, sequence: '1', scope: 'cloud-save', granted: true,
  createdAt: new Date(NOW - 1000), revokedAt: null, expiresAt: new Date(NOW + 1000), ...patch,
});
const expected = (patch = {}) => ({
  ownerId: OWNER, scope: 'cloud-save', sequence: 1, granted: true,
  createdAt: NOW - 1000, revokedAt: null, expiresAt: NOW + 1000, ...patch,
});
function memoryResult(result) {
  const calls = [];
  const database = {async query(text, values) { calls.push({text, values, receiver: this}); return result; }};
  return {calls, database, reader: createPgConsentReader(database)};
}
const memory = rows => memoryResult({rows});
function fixedInternal(error) {
  assert.ok(error instanceof DomainError);
  assert.equal(error.code, 'INTERNAL_ERROR');
  assert.equal(error.status, 500);
  assert.equal(error.message, new DomainError('INTERNAL_ERROR').message);
  return true;
}
async function badResult(result, label) {
  const fixture = memoryResult(result);
  await assert.rejects(() => fixture.reader.findLatestForOwner(OWNER), fixedInternal, label);
  assert.equal(fixture.calls.length, 1, label);
}
const badRow = (row, label) => badResult({rows: [row]}, label);

// One top-level test per behavioral boundary; table entries are assertions, not padded test counts.
test('construction is inert and exposes only a frozen ConsentReader', async () => {
  let methodReads = 0;
  let queries = 0;
  const database = {get query() { methodReads += 1; return async () => { queries += 1; return {rows: []}; }; }};
  const reader = createPgConsentReader(database);
  assert.equal(methodReads, 0);
  assert.equal(queries, 0);
  assert.deepEqual(Reflect.ownKeys(reader), ['findLatestForOwner']);
  assert.ok(Object.isFrozen(reader));
  assert.deepEqual(await reader.findLatestForOwner(OWNER), []);
  assert.equal(methodReads, 1);
  assert.equal(queries, 1);
});

test('fixed bounded DISTINCT ON SQL binds only $1 in a string array and retains the port receiver', async () => {
  const fixture = memory([]);
  await fixture.reader.findLatestForOwner(OWNER);
  await fixture.reader.findLatestForOwner('owner_b');
  assert.equal(fixture.calls.length, 2);
  for (const [index, call] of fixture.calls.entries()) {
    assert.equal(normalizeSql(call.text), normalizeSql(EXPECTED_SQL));
    assert.deepEqual(call.text.match(/\$[0-9]+/g), ['$1']);
    assert.equal(call.text.includes(';'), false);
    assert.equal(call.text.includes(OWNER), false);
    assert.equal(call.text.includes('owner_b'), false);
    assert.ok(Array.isArray(call.values));
    assert.ok(call.values.every(value => typeof value === 'string'));
    assert.deepEqual(call.values, [index === 0 ? OWNER : 'owner_b']);
    assert.equal(call.receiver, fixture.database);
  }
  assert.equal(fixture.calls[0].text, fixture.calls[1].text);
  assert.notEqual(fixture.calls[0].values, fixture.calls[1].values);
});

test('zero, one and two latest rows map to bounded StoredConsent arrays', async () => {
  const aiRow = fresh({id: 'consent_b', scope: 'ai-analysis', sequence: '9'});
  const aiExpected = expected({scope: 'ai-analysis', sequence: 9});
  for (const [rows, wanted] of [[[], []], [[fresh()], [expected()]], [[aiRow, fresh()], [aiExpected, expected()]]]) {
    const fixture = memory(rows);
    const actual = await fixture.reader.findLatestForOwner(OWNER);
    assert.deepEqual(actual, wanted);
    assert.ok(Object.isFrozen(actual));
    assert.ok(actual.every(Object.isFrozen));
    assert.equal(fixture.calls.length, 1);
  }
});

test('different scopes may share a sequence and preserve independent granted or revoked state', async () => {
  const rows = [fresh(), fresh({id: 'consent_b', scope: 'ai-analysis', sequence: 1n, granted: false, revokedAt: new Date(NOW)})];
  const actual = await memory(rows).reader.findLatestForOwner(OWNER);
  assert.deepEqual(actual, [expected(), expected({scope: 'ai-analysis', granted: false, revokedAt: NOW})]);
});

test('null-prototype own-data rows and a class QueryResult map without mutating driver data', async () => {
  const row = Object.freeze(Object.assign(Object.create(null), fresh()));
  const rows = Object.freeze([row]);
  class QueryResult { constructor() { this.rows = rows; } }
  const result = Object.freeze(new QueryResult());
  const before = Object.getOwnPropertyDescriptors(row);
  const actual = await memoryResult(result).reader.findLatestForOwner(OWNER);
  assert.deepEqual(actual, [expected()]);
  assert.notEqual(actual, rows);
  assert.notEqual(actual[0], row);
  assert.equal(result.rows, rows);
  assert.deepEqual(Object.getOwnPropertyDescriptors(row), before);
  assert.equal(row.createdAt.getTime(), NOW - 1000);
});

test('canonical decimal strings and bigint accept 1, MAX-1 and MAX before exact number conversion', async () => {
  for (const integer of [1n, MAX - 1n, MAX]) {
    for (const raw of [integer, integer.toString()]) {
      const [actual] = await memory([fresh({sequence: raw})]).reader.findLatestForOwner(OWNER);
      assert.equal(actual.sequence, Number(integer));
      assert.ok(Number.isSafeInteger(actual.sequence));
      assert.equal(BigInt(actual.sequence), integer);
    }
  }
});

test('number values, noncanonical text and original BIGINT out-of-range values use fixed INTERNAL_ERROR', async () => {
  const invalid = [
    undefined, null, false, [], {}, new String('1'), 0, 1, 1.5, Number(MAX), NaN, Infinity,
    0n, -1n, MAX + 1n, MAX + 2n, '', '0', '00', '01', '+1', '-1', ' 1', '1 ', '1\n',
    '1.0', '1e0', '0x1', '1_000', '9007199254740992', '9007199254740993', '9'.repeat(40),
  ];
  for (const [index, sequence] of invalid.entries()) await badRow(fresh({sequence}), `invalid sequence case ${index}`);
});

test('invalid owner arguments fail before invoking QueryPort', async () => {
  const fixture = memory([]);
  for (const owner of [undefined, null, false, 1, '', ' ', '../owner_a', "owner_a' OR true", 'a'.repeat(101), new String(OWNER)]) {
    await assert.rejects(() => fixture.reader.findLatestForOwner(owner), fixedInternal);
  }
  assert.equal(fixture.calls.length, 0);
});

test('row identifiers are validated and owner equality is strict with no cross-owner data returned', async () => {
  for (const patch of [
    {id: ''}, {id: 1}, {id: 'bad/id'}, {id: 'a'.repeat(101)}, {ownerId: ''}, {ownerId: 1},
    {ownerId: 'owner_b'}, {ownerId: 'OWNER_A'}, {ownerId: new String(OWNER)},
  ]) await badRow(fresh(patch), 'invalid id or owner');
});

test('duplicate or unknown scopes and nonboolean granted fields use fixed INTERNAL_ERROR', async () => {
  await badResult({rows: [fresh(), fresh({id: 'consent_b', sequence: '2'})]}, 'duplicate scope');
  for (const scope of [undefined, null, '', 'cloud_save', 'CLOUD-SAVE', 'other-scope', new String('cloud-save')]) {
    await badRow(fresh({scope}), 'invalid scope');
  }
  for (const granted of [undefined, null, 0, 1, 'true', 'false', new Boolean(false)]) {
    await badRow(fresh({granted}), 'invalid granted');
  }
});

test('a third result row is a contract error instead of a history scan or silent truncation', async () => {
  const rows = [fresh(), fresh({id: 'consent_b', scope: 'ai-analysis'}), fresh({id: 'consent_c', sequence: '2'})];
  let accessed = 0;
  Object.defineProperty(rows, '0', {get() { accessed += 1; throw new Error('unexpected row access'); }});
  await badResult({rows}, 'LIMIT 3 sentinel');
  assert.equal(accessed, 0);
  await badResult({rows: Array(4)}, 'more than the sentinel');
});

test('all eight required SQL aliases must exist as own data fields', async () => {
  for (const field of FIELDS) {
    const row = fresh();
    delete row[field];
    await badRow(row, `missing ${field}`);
  }
});

test('getters on each required alias are rejected without evaluation', async () => {
  let reads = 0;
  for (const field of FIELDS) {
    const row = fresh();
    Object.defineProperty(row, field, {enumerable: true, get() { reads += 1; throw new Error('row field detail'); }});
    await badRow(row, `getter ${field}`);
  }
  assert.equal(reads, 0);
});

test('inherited aliases and nonplain row prototypes are rejected', async () => {
  for (const field of FIELDS) {
    const row = fresh();
    const inherited = {[field]: row[field]};
    delete row[field];
    Object.setPrototypeOf(row, inherited);
    await badRow(row, `inherited ${field}`);
  }
  class ConsentRow { constructor() { Object.assign(this, fresh()); } }
  for (const row of [new ConsentRow(), Object.create(fresh()), [], null, 'row', 1, false]) {
    await badRow(row, 'nonplain row');
  }
});

test('non-result objects and non-array rows never become an empty successful read', async () => {
  for (const result of [undefined, null, false, 1, 'result', [], {}, {rows: null}, {rows: {}}, {rows: '[]'}, {rows: new Set()}]) {
    await badResult(result, 'malformed result');
  }
  const callable = () => {};
  callable.rows = [];
  await badResult(callable, 'function result');
});

test('rows must be own result data, not an inherited property or getter', async () => {
  let reads = 0;
  const getter = {get rows() { reads += 1; throw new Error('rows detail'); }};
  await badResult(getter, 'own rows getter');
  await badResult(Object.create({rows: []}), 'inherited rows');
  await badResult(Object.create(getter), 'inherited rows getter');
  assert.equal(reads, 0);
});

test('sparse, inherited and accessor array slots are rejected without evaluating getters', async () => {
  await badResult({rows: Array(1)}, 'sparse slot');
  const inherited = Array(1);
  Object.setPrototypeOf(inherited, {0: fresh()});
  await badResult({rows: inherited}, 'inherited slot');
  let reads = 0;
  const getter = [fresh()];
  Object.defineProperty(getter, '0', {get() { reads += 1; throw new Error('slot detail'); }});
  await badResult({rows: getter}, 'slot getter');
  assert.equal(reads, 0);
});

test('throwing descriptors or prototypes are normalized to fixed INTERNAL_ERROR', async () => {
  const detail = new Error('untrusted descriptor detail');
  const throwingResult = new Proxy({rows: []}, {getOwnPropertyDescriptor() { throw detail; }});
  const throwingRow = new Proxy(fresh(), {getOwnPropertyDescriptor() { throw detail; }});
  const throwingPrototype = new Proxy(fresh(), {getPrototypeOf() { throw detail; }});
  await badResult(throwingResult, 'result descriptor');
  await badRow(throwingRow, 'row descriptor');
  await badRow(throwingPrototype, 'row prototype');
  const revoked = Proxy.revocable({rows: []}, {});
  const result = Promise.resolve(revoked.proxy);
  revoked.revoke();
  let calls = 0;
  const reader = createPgConsentReader({query() { calls += 1; return result; }});
  await assert.rejects(() => reader.findLatestForOwner(OWNER), fixedInternal, 'revoked result proxy');
  assert.equal(calls, 1);
});

test('valid Date values retain exact milliseconds, explicit nulls and intrinsic Date reads', async () => {
  let reads = 0;
  const created = new Date(-1);
  Object.defineProperty(created, 'getTime', {get() { reads += 1; throw new Error('Date override'); }});
  const row = fresh({granted: false, createdAt: created, revokedAt: new Date(0), expiresAt: new Date(1)});
  assert.deepEqual(await memory([row]).reader.findLatestForOwner(OWNER), [expected({granted: false, createdAt: -1, revokedAt: 0, expiresAt: 1})]);
  assert.equal(reads, 0);
  const unbounded = fresh({createdAt: new Date(0), revokedAt: null, expiresAt: null});
  assert.deepEqual(await memory([unbounded]).reader.findLatestForOwner(OWNER), [expected({createdAt: 0, revokedAt: null, expiresAt: null})]);
});

test('invalid Dates and non-Date timestamp representations fail without coercion', async () => {
  const invalid = [undefined, '2026-12-06T00:00:00Z', NOW, NaN, {}, new Date(NaN), Object.create(Date.prototype), new Proxy(new Date(NOW), {})];
  for (const field of ['createdAt', 'revokedAt', 'expiresAt']) {
    for (const [index, value] of invalid.entries()) await badRow(fresh({[field]: value}), `${field} invalid Date ${index}`);
  }
  await badRow(fresh({createdAt: null}), 'createdAt null');
});

test('revocation and expiry relations preserve the frozen SQL CHECK constraints', async () => {
  for (const patch of [
    {granted: true, revokedAt: new Date(NOW)},
    {granted: false, revokedAt: new Date(NOW - 1001)},
    {expiresAt: new Date(NOW - 1000)},
    {expiresAt: new Date(NOW - 1001)},
  ]) await badRow(fresh(patch), 'invalid consent time or state relation');
  const row = fresh({granted: false, revokedAt: new Date(NOW - 1000)});
  assert.deepEqual(await memory([row]).reader.findLatestForOwner(OWNER), [expected({granted: false, revokedAt: NOW - 1000})]);
});

test('query rejections propagate unchanged for the upper fixed-500 mapper without retries', async () => {
  for (const synchronous of [false, true]) {
    const failure = new Error('driver detail /srv/private/consent connection=synthetic');
    let calls = 0;
    const database = {query() { calls += 1; if (synchronous) throw failure; return Promise.reject(failure); }};
    const reader = createPgConsentReader(database);
    await assert.rejects(() => reader.findLatestForOwner(OWNER), error => error === failure);
    assert.equal(calls, 1);
    const mapped = errorEnvelope(failure, 'consent-query-fixture');
    assert.equal(mapped.status, 500);
    assert.deepEqual(mapped.body.error, {code: 'INTERNAL_ERROR', message: new DomainError('INTERNAL_ERROR').message});
    assert.equal(JSON.stringify(mapped).includes(failure.message), false);
  }
});
