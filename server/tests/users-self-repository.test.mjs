import test from 'node:test';
import assert from 'node:assert/strict';
import {DomainError, errorEnvelope} from '../src/core/errors.ts';
import {createPgUserReader} from '../src/modules/users/repository.ts';

// Finite synthetic QueryPort replies only; no driver, SQL engine or connection.
const USER_ID = 'owner_a';
const AT = 1796515200123;
const MAX_DATE = 8640000000000000;
const SECRET = 'synthetic-private-driver-detail';
const SQL = 'SELECT u."id" AS "userId", u."created_at" AS "createdAt", u."disabled_at" AS "disabledAt" FROM "users" u WHERE u."id"=$1 LIMIT 2';
const FIELDS = ['userId', 'createdAt', 'disabledAt'];
const expected = () => ({userId: USER_ID, createdAt: AT, disabledAt: null});
const fresh = (overrides = {}) => ({userId: USER_ID, createdAt: new Date(AT), disabledAt: null, ...overrides});

function fixturePromise(promise) {
  const calls = [];
  const database = {query(text, values) {calls.push({text, values, receiver: this}); return promise;}};
  return {database, calls, reader: createPgUserReader(database)};
}
function fixture(result) {return fixturePromise(Promise.resolve(result));}
function fixedInternal(error) {
  assert.ok(error instanceof DomainError);
  assert.equal(error.code, 'INTERNAL_ERROR'); assert.equal(error.status, 500);
  assert.equal(error.message, new DomainError('INTERNAL_ERROR').message);
  assert.deepEqual(Reflect.ownKeys(error).filter(key => key !== 'stack').sort(), ['code', 'message', 'name', 'status']);
  const mapped = errorEnvelope(error, 'users_repository_fixture');
  assert.equal(mapped.status, 500); assert.equal(mapped.body.error.code, 'INTERNAL_ERROR');
  assert.ok(!JSON.stringify(mapped).includes(SECRET)); return true;
}
function fixedCapability(error) {
  assert.equal(Object.getPrototypeOf(error), TypeError.prototype);
  assert.equal(error.message, 'Explicit user query capability required.');
  assert.deepEqual(Reflect.ownKeys(error).filter(key => key !== 'stack'), ['message']); return true;
}
async function badResult(result) {
  const f = fixture(result);
  await assert.rejects(() => f.reader.findByUserId(USER_ID), fixedInternal);
  assert.equal(f.calls.length, 1);
}
function poison(counter) {
  return new Proxy({}, {get() {counter.reads++; throw new Error(SECRET);}});
}

// Each registration is explicit and bounded; table loops never register more tests.
test('construction is inert and exposes only a frozen reader', {timeout: 2000}, async () => {
  let calls = 0, reads = 0;
  const database = {query() {calls++; return Promise.resolve({rows: []});}};
  for (const key of ['connect', 'end', 'password', 'then']) Object.defineProperty(database, key, {get() {reads++; throw new Error(SECRET);}});
  const reader = createPgUserReader(database);
  assert.equal(calls, 0); assert.equal(reads, 0);
  assert.deepEqual(Reflect.ownKeys(reader), ['findByUserId']); assert.ok(Object.isFrozen(reader));
  assert.equal(await reader.findByUserId(USER_ID), null); assert.equal(calls, 1); assert.equal(reads, 0);
});
test('null-prototype own-data capability and non-enumerable query are accepted', {timeout: 2000}, async () => {
  const database = Object.create(null); let receiver;
  Object.defineProperty(database, 'query', {value: function () {receiver = this; return Promise.resolve({rows: [fresh()]});}});
  const reader = createPgUserReader(database);
  assert.deepEqual(await reader.findByUserId(USER_ID), expected()); assert.equal(receiver, database);
});
test('pg QueryResult class instance with own rows is accepted', {timeout: 2000}, async () => {
  class QueryResult {constructor() {this.rows = [fresh()]; this.rowCount = 1; this.command = 'SELECT';}}
  const f = fixture(new QueryResult());
  assert.deepEqual(await f.reader.findByUserId(USER_ID), expected()); assert.equal(f.calls[0].receiver, f.database);
});
test('zero own rows returns null across plain and class result envelopes', {timeout: 2000}, async () => {
  class QueryResult {constructor() {this.rows = Object.freeze([]);}}
  for (const result of [{rows: []}, Object.assign(Object.create(null), {rows: []}), new QueryResult()]) {
    const f = fixture(result); assert.equal(await f.reader.findByUserId(USER_ID), null); assert.equal(f.calls.length, 1);
  }
});
test('SQL and bound values select only the requested account metadata', {timeout: 2000}, async () => {
  const f = fixture({rows: [fresh()]}); assert.deepEqual(await f.reader.findByUserId(USER_ID), expected());
  assert.equal(f.calls.length, 1); const call = f.calls[0];
  assert.equal(call.text, SQL); assert.deepEqual(call.text.match(/\$[0-9]+/g), ['$1']);
  assert.deepEqual(call.values, [USER_ID]); assert.ok(Array.isArray(call.values));
  assert.ok(!call.text.includes(USER_ID)); assert.doesNotMatch(call.text, /password|username|email|token|credential|INSERT|UPDATE|DELETE/i);
});
test('valid identifier boundaries are bound verbatim without normalization', {timeout: 2000}, async () => {
  for (const userId of ['a', '0', '_', '-', 'Owner-A_9', 'A'.repeat(100)]) {
    const f = fixture({rows: [fresh({userId})]});
    assert.deepEqual(await f.reader.findByUserId(userId), {...expected(), userId});
    assert.deepEqual(f.calls[0].values, [userId]); assert.equal(f.calls[0].text, SQL);
  }
});
test('invalid identifiers produce fixed internal errors before any query or coercion', {timeout: 2000}, async () => {
  const counter = {reads: 0}; const coercion = {toString() {counter.reads++; throw new Error(SECRET);}};
  const revoked = Proxy.revocable({}, {}); revoked.revoke();
  const invalid = ['', 'a'.repeat(101), ' owner_a', 'owner_a ', 'owner_a\n', 'owner_a\r', 'owner.a', 'owner/a', 'owner\u0000a', "' OR 1=1--", '所有者', null, undefined, false, 1, 1n, Symbol('id'), [], {}, new String(USER_ID), coercion, poison(counter), revoked.proxy];
  const f = fixture({rows: []});
  for (const userId of invalid) await assert.rejects(() => f.reader.findByUserId(userId), fixedInternal);
  assert.equal(f.calls.length, 0); assert.equal(counter.reads, 0);
});
test('invalid capability outer values have one fixed construction TypeError', {timeout: 2000}, () => {
  for (const value of [null, undefined, true, 0, 1n, 'query', Symbol('query'), [], () => {}, {}, new Date(AT), new Map()]) {
    assert.throws(() => createPgUserReader(value), fixedCapability);
  }
});
test('inherited query data and inherited getters are never accepted or invoked', {timeout: 2000}, () => {
  let reads = 0, calls = 0; const query = () => {calls++; return Promise.resolve({rows: []});};
  const getterPrototype = Object.defineProperty({}, 'query', {get() {reads++; return query;}});
  for (const database of [Object.create({query}), Object.create(getterPrototype)]) assert.throws(() => createPgUserReader(database), fixedCapability);
  assert.equal(reads, 0); assert.equal(calls, 0);
});
test('own query getter or setter is rejected without construction effects', {timeout: 2000}, () => {
  let reads = 0, writes = 0;
  for (const descriptor of [{get() {reads++; throw new Error(SECRET);}}, {get() {reads++; return () => {};}, set() {writes++;}}, {set() {writes++;}}]) {
    const database = Object.defineProperty({}, 'query', descriptor);
    assert.throws(() => createPgUserReader(database), fixedCapability);
  }
  assert.equal(reads, 0); assert.equal(writes, 0);
});
test('own non-callable query values preserve absent null and undefined distinctions', {timeout: 2000}, () => {
  for (const query of [null, undefined, false, 0, 'query', {}, [], Promise.resolve({rows: []})]) {
    assert.throws(() => createPgUserReader({query}), fixedCapability);
  }
});
test('proxy and revoked capabilities are rejected before proxy traps', {timeout: 2000}, () => {
  let traps = 0;
  const proxy = new Proxy({query() {}}, {get() {traps++; throw new Error(SECRET);}, getPrototypeOf() {traps++; throw new Error(SECRET);}, getOwnPropertyDescriptor() {traps++; throw new Error(SECRET);}});
  const revoked = Proxy.revocable({query() {}}, {}); revoked.revoke();
  for (const database of [proxy, revoked.proxy]) assert.throws(() => createPgUserReader(database), fixedCapability);
  assert.equal(traps, 0);
});
test('proxy query functions are rejected without apply or descriptor traps', {timeout: 2000}, () => {
  let traps = 0;
  const query = new Proxy(function () {}, {apply() {traps++; throw new Error(SECRET);}, get() {traps++; throw new Error(SECRET);}});
  const revoked = Proxy.revocable(function () {}, {}); revoked.revoke();
  for (const value of [query, revoked.proxy]) assert.throws(() => createPgUserReader({query: value}), fixedCapability);
  assert.equal(traps, 0);
});
test('query replacement after capture preserves original method and receiver', {timeout: 2000}, async () => {
  const calls = []; let replacements = 0;
  const database = {query(text, values) {calls.push({text, values, receiver: this}); return Promise.resolve({rows: [fresh()]});}};
  const reader = createPgUserReader(database);
  database.query = () => {replacements++; throw new Error(SECRET);};
  assert.deepEqual(await reader.findByUserId(USER_ID), expected());
  assert.equal(calls.length, 1); assert.equal(calls[0].receiver, database); assert.equal(replacements, 0);
});
test('query changed to a throwing getter after capture is never read', {timeout: 2000}, async () => {
  let calls = 0, reads = 0;
  const database = {query() {calls++; assert.equal(this, database); return Promise.resolve({rows: []});}};
  const reader = createPgUserReader(database);
  Object.defineProperty(database, 'query', {get() {reads++; throw new Error(SECRET);}});
  assert.equal(await reader.findByUserId(USER_ID), null); assert.equal(calls, 1); assert.equal(reads, 0);
});
test('captured function call and apply getters are ignored by Reflect.apply', {timeout: 2000}, async () => {
  let reads = 0, calls = 0; let database;
  function query() {calls++; assert.equal(this, database); return Promise.resolve({rows: [fresh()]});}
  for (const key of ['call', 'apply', 'bind']) Object.defineProperty(query, key, {configurable: true, get() {reads++; throw new Error(SECRET);}});
  database = {query}; const reader = createPgUserReader(database);
  assert.deepEqual(await reader.findByUserId(USER_ID), expected()); assert.equal(reads, 0); assert.equal(calls, 1);
});
test('late function call replacement has no effect on captured invocation', {timeout: 2000}, async () => {
  const f = fixture({rows: [fresh()]}); let calls = 0;
  Object.defineProperty(f.database.query, 'call', {value() {calls++; throw new Error(SECRET);}});
  assert.deepEqual(await f.reader.findByUserId(USER_ID), expected()); assert.equal(calls, 0); assert.equal(f.calls.length, 1);
});
test('detached reader method still invokes the original database receiver', {timeout: 2000}, async () => {
  const f = fixture({rows: [fresh()]}); const find = f.reader.findByUserId;
  assert.deepEqual(await Reflect.apply(find, {unrelated: true}, [USER_ID]), expected());
  assert.equal(f.calls[0].receiver, f.database);
});
test('synchronous driver throws preserve exact identity outside the parse catch', {timeout: 2000}, async () => {
  for (const detail of [new Error(SECRET), new DomainError('AUTH_REQUIRED'), {message: SECRET}, null, undefined, SECRET, Symbol('driver')]) {
    let calls = 0; const reader = createPgUserReader({query() {calls++; throw detail;}});
    await assert.rejects(() => reader.findByUserId(USER_ID), error => {assert.equal(error, detail); return true;});
    assert.equal(calls, 1);
  }
});
test('asynchronous driver rejections preserve exact identity without retries', {timeout: 2000}, async () => {
  for (const detail of [new Error(SECRET), new DomainError('CONSENT_REQUIRED'), {message: SECRET}, null, undefined, SECRET, Symbol('driver')]) {
    let calls = 0; const reader = createPgUserReader({query() {calls++; return Promise.reject(detail);}});
    await assert.rejects(() => reader.findByUserId(USER_ID), error => {assert.equal(error, detail); return true;});
    assert.equal(calls, 1);
  }
});
test('malformed result envelopes become fixed internal errors', {timeout: 2000}, async () => {
  for (const result of [null, undefined, false, 1, 1n, 'result', Symbol('result'), [], [fresh()], () => {}]) await badResult(result);
});
test('missing inherited null and undefined rows each fail rather than meaning zero', {timeout: 2000}, async () => {
  for (const result of [{}, Object.create({rows: []}), {rows: null}, {rows: undefined}]) await badResult(result);
});
test('rows getters are rejected without invocation', {timeout: 2000}, async () => {
  let reads = 0;
  for (const descriptor of [{get() {reads++; return [];}}, {get() {reads++; throw new Error(SECRET);}}, {set() {throw new Error(SECRET);}}]) {
    await badResult(Object.defineProperty({}, 'rows', descriptor));
  }
  assert.equal(reads, 0);
});
test('proxy result envelope fails without descriptor or prototype trap evaluation', {timeout: 2000}, async () => {
  let traps = 0;
  const result = new Proxy({rows: [fresh()]}, {getOwnPropertyDescriptor() {traps++; throw new Error(SECRET);}, getPrototypeOf() {traps++; throw new Error(SECRET);}});
  await badResult(result); assert.equal(traps, 0);
});
test('already-settled revoked result envelope is a parse fault not a driver throw', {timeout: 2000}, async () => {
  const revocable = Proxy.revocable({rows: []}, {});
  const promise = Promise.resolve(revocable.proxy); revocable.revoke();
  const f = fixturePromise(promise);
  await assert.rejects(() => f.reader.findByUserId(USER_ID), fixedInternal); assert.equal(f.calls.length, 1);
});
test('array-like objects and non-array rows fail without value coercion', {timeout: 2000}, async () => {
  const counter = {reads: 0};
  for (const rows of [{0: fresh(), length: 1}, {}, new Map(), 'rows', 0, true, () => {}, poison(counter)]) await badResult({rows});
  assert.equal(counter.reads, 0);
});
test('proxy and revoked rows arrays fail before array traps', {timeout: 2000}, async () => {
  let traps = 0;
  const rows = new Proxy([fresh()], {get() {traps++; throw new Error(SECRET);}, getOwnPropertyDescriptor() {traps++; throw new Error(SECRET);}});
  const revoked = Proxy.revocable([], {}); revoked.revoke();
  for (const value of [rows, revoked.proxy]) await badResult({rows: value}); assert.equal(traps, 0);
});
test('sparse single rows and inherited array index fail', {timeout: 2000}, async () => {
  const sparse = Array(1), inherited = Array(1);
  Object.setPrototypeOf(inherited, Object.assign(Object.create(Array.prototype), {0: fresh()}));
  await badResult({rows: sparse}); await badResult({rows: inherited});
});
test('first row getters are rejected without evaluation', {timeout: 2000}, async () => {
  let reads = 0; const rows = [];
  Object.defineProperty(rows, '0', {get() {reads++; throw new Error(SECRET);}});
  await badResult({rows}); assert.equal(reads, 0);
});
test('multiple rows fail immediately without inspecting any row values', {timeout: 2000}, async () => {
  let reads = 0;
  for (const count of [2, 3, 100000]) {
    const rows = Array(count); Object.defineProperty(rows, '0', {get() {reads++; throw new Error(SECRET);}});
    await badResult({rows});
  }
  assert.equal(reads, 0);
});
test('a single null or undefined row is distinct from a zero-row result', {timeout: 2000}, async () => {
  for (const row of [null, undefined]) await badResult({rows: [row]});
  assert.equal(await fixture({rows: []}).reader.findByUserId(USER_ID), null);
});
test('rows must be plain objects or null-prototype records', {timeout: 2000}, async () => {
  class Record {constructor() {Object.assign(this, fresh());}}
  for (const row of [new Record(), Object.assign(Object.create({}), fresh()), [], () => {}, false, 1, 'row', new Date(AT)]) await badResult({rows: [row]});
});
test('proxy and revoked records fail without reading proxy traps', {timeout: 2000}, async () => {
  let traps = 0;
  const row = new Proxy(fresh(), {get() {traps++; throw new Error(SECRET);}, getPrototypeOf() {traps++; throw new Error(SECRET);}, getOwnPropertyDescriptor() {traps++; throw new Error(SECRET);}});
  const revoked = Proxy.revocable(fresh(), {}); revoked.revoke();
  for (const value of [row, revoked.proxy]) await badResult({rows: [value]}); assert.equal(traps, 0);
});
test('each required field must be present as own data', {timeout: 2000}, async () => {
  for (const field of FIELDS) {
    const missing = fresh(); delete missing[field]; await badResult({rows: [missing]});
    const inherited = fresh(); const value = inherited[field]; delete inherited[field];
    Object.setPrototypeOf(inherited, {[field]: value}); await badResult({rows: [inherited]});
  }
});
test('required field accessors fail without getter or setter execution', {timeout: 2000}, async () => {
  let reads = 0, writes = 0;
  for (const field of FIELDS) {
    const row = fresh(); Object.defineProperty(row, field, {get() {reads++; throw new Error(SECRET);}, set() {writes++;}});
    await badResult({rows: [row]});
    const setter = fresh(); Object.defineProperty(setter, field, {set() {writes++;}}); await badResult({rows: [setter]});
  }
  assert.equal(reads, 0); assert.equal(writes, 0);
});
test('foreign owner and invalid returned IDs fail without projection', {timeout: 2000}, async () => {
  const counter = {reads: 0};
  for (const userId of ['owner_b', '', 'a'.repeat(101), 'owner a', null, undefined, 1, {}, poison(counter)]) await badResult({rows: [fresh({userId})]});
  assert.equal(counter.reads, 0);
});
test('createdAt accepts only finite safe intrinsic Date milliseconds', {timeout: 2000}, async () => {
  const counter = {reads: 0}; const revoked = Proxy.revocable(new Date(AT), {}); revoked.revoke();
  const invalid = [null, undefined, AT, String(AT), new Date(NaN), new Date(Infinity), new Date(MAX_DATE + 1), Object.create(Date.prototype), Date.prototype, {}, [], poison(counter), new Proxy(new Date(AT), {}), revoked.proxy];
  for (const createdAt of invalid) await badResult({rows: [fresh({createdAt})]}); assert.equal(counter.reads, 0);
});
test('disabledAt must be explicit null or an intrinsic valid Date', {timeout: 2000}, async () => {
  for (const disabledAt of [undefined, AT, String(AT), false, {}, Object.create(Date.prototype), new Date(NaN), new Date(MAX_DATE + 1), new Proxy(new Date(AT), {})]) {
    await badResult({rows: [fresh({disabledAt})]});
  }
  const absent = fresh(); delete absent.disabledAt; await badResult({rows: [absent]});
  assert.deepEqual(await fixture({rows: [fresh({disabledAt: null})]}).reader.findByUserId(USER_ID), expected());
});
test('disabledAt ordering follows the users DDL including equality', {timeout: 2000}, async () => {
  await badResult({rows: [fresh({disabledAt: new Date(AT - 1)})]});
  for (const disabledAt of [AT, AT + 1, MAX_DATE]) {
    const f = fixture({rows: [fresh({disabledAt: new Date(disabledAt)})]});
    assert.deepEqual(await f.reader.findByUserId(USER_ID), {...expected(), disabledAt});
  }
});
test('Date boundaries and epoch preserve safe integer timestamps exactly', {timeout: 2000}, async () => {
  for (const createdAt of [-MAX_DATE, -1, 0, 1, MAX_DATE]) {
    for (const disabledAt of [null, createdAt]) {
      const row = fresh({createdAt: new Date(createdAt), disabledAt: disabledAt === null ? null : new Date(disabledAt)});
      assert.deepEqual(await fixture({rows: [row]}).reader.findByUserId(USER_ID), {userId: USER_ID, createdAt, disabledAt});
    }
  }
});
test('Date method and coercion overrides are ignored for both timestamps', {timeout: 2000}, async () => {
  let reads = 0;
  const date = at => {
    const value = new Date(at);
    for (const key of ['getTime', 'valueOf', 'toString', 'toISOString', Symbol.toPrimitive]) Object.defineProperty(value, key, {get() {reads++; throw new Error(SECRET);}});
    return value;
  };
  const row = fresh({createdAt: date(AT), disabledAt: date(AT + 1)});
  assert.deepEqual(await fixture({rows: [row]}).reader.findByUserId(USER_ID), {...expected(), disabledAt: AT + 1}); assert.equal(reads, 0);
});
test('intrinsic Date subclasses and null-prototype Dates retain their internal slots', {timeout: 2000}, async () => {
  let reads = 0; class FixtureDate extends Date {get getTime() {reads++; throw new Error(SECRET);}}
  const createdAt = new FixtureDate(AT), disabledAt = new Date(AT + 1); Object.setPrototypeOf(disabledAt, null);
  assert.deepEqual(await fixture({rows: [fresh({createdAt, disabledAt})]}).reader.findByUserId(USER_ID), {...expected(), disabledAt: AT + 1});
  assert.equal(reads, 0);
});
test('returned snapshots are detached frozen records without shared Date state', {timeout: 2000}, async () => {
  const row = fresh({disabledAt: new Date(AT + 1)}), rows = [row], result = {rows};
  const f = fixture(result), stored = await f.reader.findByUserId(USER_ID);
  assert.ok(Object.isFrozen(stored)); assert.deepEqual(Reflect.ownKeys(stored), FIELDS);
  row.createdAt.setTime(0); row.disabledAt.setTime(0); row.userId = 'owner_b'; rows[0] = fresh(); result.rows = [];
  assert.deepEqual(stored, {...expected(), disabledAt: AT + 1});
  assert.throws(() => {stored.createdAt = 0;}, TypeError);
});
test('extra driver and credential columns are ignored and never projected', {timeout: 2000}, async () => {
  let reads = 0; const row = fresh();
  for (const key of ['passwordHash', 'password_hash', 'username', 'email', 'token', 'toJSON', Symbol('private')]) {
    Object.defineProperty(row, key, {get() {reads++; throw new Error(SECRET);}});
  }
  Object.defineProperty(row, 'unrelatedData', {value: SECRET, enumerable: true});
  const stored = await fixture({rows: [row]}).reader.findByUserId(USER_ID);
  assert.deepEqual(stored, expected()); assert.deepEqual(Reflect.ownKeys(stored), FIELDS);
  assert.ok(!JSON.stringify(stored).includes(SECRET)); assert.equal(reads, 0);
});
test('unrelated result and array metadata getters stay untouched', {timeout: 2000}, async () => {
  let reads = 0; const rows = [fresh()]; const result = {rows};
  for (const object of [result, rows]) for (const key of ['command', 'rowCount', 'fields', Symbol.iterator]) {
    Object.defineProperty(object, key, {get() {reads++; throw new Error(SECRET);}});
  }
  assert.deepEqual(await fixture(result).reader.findByUserId(USER_ID), expected()); assert.equal(reads, 0);
});
test('non-enumerable required fields on a null-prototype row are valid own data', {timeout: 2000}, async () => {
  const original = fresh(), row = Object.create(null);
  for (const key of FIELDS) Object.defineProperty(row, key, {value: original[key]});
  const rows = Object.freeze([Object.freeze(row)]), result = Object.freeze({rows});
  assert.deepEqual(await fixture(result).reader.findByUserId(USER_ID), expected());
});
test('independent concurrent reads bind separate IDs arrays and retained receiver', {timeout: 2000}, async () => {
  const calls = [], database = {query(text, values) {calls.push({text, values, receiver: this}); return Promise.resolve({rows: [fresh({userId: values[0]})]});}};
  const reader = createPgUserReader(database);
  const values = await Promise.all([reader.findByUserId(USER_ID), reader.findByUserId('owner_b')]);
  assert.deepEqual(values, [expected(), {...expected(), userId: 'owner_b'}]); assert.equal(calls.length, 2);
  assert.notEqual(calls[0].values, calls[1].values);
  for (const call of calls) {assert.equal(call.text, SQL); assert.equal(call.receiver, database); assert.equal(call.values.length, 1);}
});
