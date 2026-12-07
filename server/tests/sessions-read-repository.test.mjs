import test from 'node:test';
import assert from 'node:assert/strict';
import {DomainError, errorEnvelope} from '../src/core/errors.ts';
import {createPgExpressionSessionReader} from '../src/modules/sessions/repository.ts';

// Explicitly synthetic, finite QueryPort replies. No pg driver or SQL execution.
const B = {timeout: 3000}, ID = 'expression_A', OWNER = 'owner_A', AT = 1796515200123, MAX = 8640000000000000;
const SECRET = 'private-expression-driver-detail';
const SQL = 'SELECT s.id AS "sessionId", s.owner_id AS "ownerId", s.created_at AS "createdAt" FROM "sessions" s WHERE s.id=$1 AND s.owner_id=$2 LIMIT 2';
const FIELDS = ['sessionId', 'ownerId', 'createdAt'];
const fresh = (extra = {}) => ({sessionId: ID, ownerId: OWNER, createdAt: new Date(AT), ...extra});
const expected = (extra = {}) => ({sessionId: ID, ownerId: OWNER, createdAt: AT, ...extra});
function fixture(result) {
  const calls = [], database = {query(text, values) {calls.push({text, values, receiver: this}); return Promise.resolve(result);}};
  return {database, calls, reader: createPgExpressionSessionReader(database)};
}
function internal(error) {
  assert(error instanceof DomainError); assert.equal(error.code, 'INTERNAL_ERROR'); assert.equal(error.status, 500);
  const mapped = errorEnvelope(error, 'expression_repository_fixture');
  assert.deepEqual(mapped.body.error, {code: 'INTERNAL_ERROR', message: '服务暂时未完成请求。'}); assert.equal(mapped.status, 500);
  assert(!JSON.stringify(mapped).includes(SECRET)); return true;
}
function capability(error) {assert.equal(Object.getPrototypeOf(error), TypeError.prototype); assert.equal(error.message, 'Explicit expression-session query capability required.'); return true;}
async function bad(result) {const f = fixture(result); await assert.rejects(f.reader.findForOwner(ID, OWNER), internal); assert.equal(f.calls.length, 1);}
const revoked = target => {const proxy = Proxy.revocable(target, {}); proxy.revoke(); return proxy.proxy;};

test('construction is inert, frozen and exposes only findForOwner', B, async () => {
  let calls = 0, effects = 0; const database = {query() {calls++; return Promise.resolve({rows: []});}};
  for (const key of ['connect', 'end', 'password', 'then']) Object.defineProperty(database, key, {get() {effects++; throw Error(SECRET);}});
  const reader = createPgExpressionSessionReader(database); assert.equal(calls, 0); assert.equal(effects, 0);
  assert(Object.isFrozen(reader)); assert.deepEqual(Reflect.ownKeys(reader), ['findForOwner']); assert.equal(await reader.findForOwner(ID, OWNER), null); assert.equal(calls, 1); assert.equal(effects, 0);
});
test('own nonenumerable query and null-prototype capability preserve receiver', B, async () => {
  const database = Object.create(null); let receiver;
  Object.defineProperty(database, 'query', {value: function () {receiver = this; return Promise.resolve({rows: [fresh()]});}});
  assert.deepEqual(await createPgExpressionSessionReader(database).findForOwner(ID, OWNER), expected()); assert.equal(receiver, database);
});
test('static SQL requires both expression ID and authenticated owner in order', B, async () => {
  const f = fixture({rows: [fresh()]}); assert.deepEqual(await f.reader.findForOwner(ID, OWNER), expected());
  assert.equal(f.calls.length, 1); const call = f.calls[0]; assert.equal(call.text, SQL); assert.deepEqual(call.text.match(/\$[0-9]+/g), ['$1', '$2']);
  assert.deepEqual(call.values, [ID, OWNER]); assert.equal(call.receiver, f.database);
  assert.doesNotMatch(call.text, /auth_sessions|token|name|content|expressions|INSERT|UPDATE|DELETE|RETURNING|\*/i); assert(!call.text.includes(ID)); assert(!call.text.includes(OWNER));
});
test('zero rows returns null for plain, null-prototype and pg-like result classes', B, async () => {
  class QueryResult {constructor() {this.rows = Object.freeze([]);}}
  for (const result of [{rows: []}, Object.assign(Object.create(null), {rows: []}), new QueryResult()]) {const f = fixture(result); assert.equal(await f.reader.findForOwner(ID, OWNER), null); assert.equal(f.calls.length, 1);}
});
test('QueryResult class accepts only its own rows field', B, async () => {
  class QueryResult {constructor() {this.rows = [fresh()]; this.rowCount = 1; this.command = 'SELECT';}}
  assert.deepEqual(await fixture(new QueryResult()).reader.findForOwner(ID, OWNER), expected());
});
test('both valid identifier boundaries are bound without normalization', B, async () => {
  for (const id of ['a', '0', '_', '-', 'Mixed-A_09', 'A'.repeat(100)]) {
    const f = fixture({rows: [fresh({sessionId: id, ownerId: id})]}); assert.deepEqual(await f.reader.findForOwner(id, id), expected({sessionId: id, ownerId: id})); assert.deepEqual(f.calls[0].values, [id, id]);
  }
});
test('invalid expression ID is rejected before query or string coercion', B, async () => {
  let effects = 0; const hostile = {toString() {effects++; throw Error(SECRET);}}, f = fixture({rows: []});
  for (const id of ['', 'A'.repeat(101), 'x\n', 'x\r', 'x\r\n', 'x\u0000', ' x', 'x ', 'x.y', 'x/y', '会话', null, undefined, 1, true, 1n, Symbol('id'), [], {}, new String(ID), hostile, revoked({})]) await assert.rejects(f.reader.findForOwner(id, OWNER), internal);
  assert.equal(f.calls.length, 0); assert.equal(effects, 0);
});
test('invalid or omitted owner is rejected before SQL independently of session ID', B, async () => {
  const f = fixture({rows: []}); for (const owner of [undefined, null, '', 'A'.repeat(101), OWNER + '\n', 'owner space', 0, {}, []]) await assert.rejects(f.reader.findForOwner(ID, owner), internal); assert.equal(f.calls.length, 0);
});
test('invalid outer query capabilities have a fixed construction error', B, () => {
  for (const database of [null, undefined, true, 0, 1n, 'query', Symbol('query'), [], () => {}, {}, new Date(AT), new Map()]) assert.throws(() => createPgExpressionSessionReader(database), capability);
});
test('inherited query or own accessors are rejected without execution', B, () => {
  let effects = 0; const fn = async () => {effects++; return {rows: []};};
  const inherited = Object.create({query: fn}), inheritedGetter = Object.create(Object.defineProperty({}, 'query', {get() {effects++; return fn;}}));
  for (const database of [inherited, inheritedGetter, Object.defineProperty({}, 'query', {get() {effects++; return fn;}}), Object.defineProperty({}, 'query', {set() {effects++;}}), {query: 3}]) assert.throws(() => createPgExpressionSessionReader(database), capability); assert.equal(effects, 0);
});
test('Proxy and revoked database capabilities run no traps', B, () => {
  let effects = 0; const database = new Proxy({query: async () => ({rows: []})}, {get() {effects++; throw Error(SECRET);}, getOwnPropertyDescriptor() {effects++; throw Error(SECRET);}, getPrototypeOf() {effects++; throw Error(SECRET);}});
  for (const value of [database, revoked({query() {}})]) assert.throws(() => createPgExpressionSessionReader(value), capability); assert.equal(effects, 0);
});
test('Proxy and revoked query methods are rejected without invocation', B, () => {
  let effects = 0; const fn = new Proxy(async () => ({rows: []}), {apply() {effects++; throw Error(SECRET);}});
  for (const query of [fn, revoked(() => {})]) assert.throws(() => createPgExpressionSessionReader({query}), capability); assert.equal(effects, 0);
});
test('query method and receiver are captured across replacement', B, async () => {
  const f = fixture({rows: [fresh()]}); let effects = 0; f.database.query = () => {effects++; throw Error(SECRET);};
  assert.deepEqual(await f.reader.findForOwner(ID, OWNER), expected()); assert.equal(f.calls.length, 1); assert.equal(f.calls[0].receiver, f.database); assert.equal(effects, 0);
});
test('captured query ignores a later accessor and mutable call or apply getters', B, async () => {
  const f = fixture({rows: []}); let effects = 0; const original = f.database.query;
  for (const key of ['call', 'apply']) Object.defineProperty(original, key, {get() {effects++; throw Error(SECRET);}});
  Object.defineProperty(f.database, 'query', {get() {effects++; throw Error(SECRET);}});
  assert.equal(await f.reader.findForOwner(ID, OWNER), null); assert.equal(effects, 0); assert.equal(f.calls.length, 1);
});
test('synchronous driver throw retains exact error identity without retry', B, async () => {
  const primary = Error(SECRET); let calls = 0; const reader = createPgExpressionSessionReader({query() {calls++; throw primary;}});
  await assert.rejects(reader.findForOwner(ID, OWNER), error => error === primary); assert.equal(calls, 1);
});
test('asynchronous driver rejection including DomainError retains identity', B, async () => {
  for (const primary of [Error(SECRET), new DomainError('RESOURCE_NOT_FOUND')]) {let calls = 0; const reader = createPgExpressionSessionReader({query() {calls++; return Promise.reject(primary);}}); await assert.rejects(reader.findForOwner(ID, OWNER), error => error === primary); assert.equal(calls, 1);}
});
test('invalid result outer types become fixed internal error', B, async () => {
  for (const result of [undefined, null, true, 0, 'rows', [], () => {}, {}]) await bad(result);
});
test('rows field must be own data rather than inherited or accessor', B, async () => {
  let effects = 0; for (const result of [Object.create({rows: [fresh()]}), Object.defineProperty({}, 'rows', {get() {effects++; throw Error(SECRET);}}), Object.defineProperty({}, 'rows', {set() {effects++;}})]) await bad(result); assert.equal(effects, 0);
});
test('Proxy result envelope is rejected before descriptor or prototype traps', B, async () => {
  let effects = 0; const result = new Proxy({rows: [fresh()]}, {get(target, key) {if (key === 'then') return undefined; effects++; throw Error(SECRET);}, getOwnPropertyDescriptor() {effects++; throw Error(SECRET);}, getPrototypeOf() {effects++; throw Error(SECRET);}});
  await bad(result); assert.equal(effects, 0);
});
test('rows must be an actual array without object or iterable coercion', B, async () => {
  let effects = 0; for (const rows of [undefined, null, false, 'row', {}, {0: fresh(), length: 1}, new Set([fresh()]), { [Symbol.iterator]() {effects++; throw Error(SECRET);} }]) await bad({rows}); assert.equal(effects, 0);
});
test('Proxy and revoked rows are rejected without traps', B, async () => {
  let effects = 0; const rows = new Proxy([fresh()], {get() {effects++; throw Error(SECRET);}, getOwnPropertyDescriptor() {effects++; throw Error(SECRET);}});
  await bad({rows}); await bad({rows: revoked([fresh()])}); assert.equal(effects, 0);
});
test('duplicate rows are corruption rather than an arbitrary first result', B, async () => {
  for (const rows of [[fresh(), fresh()], [fresh(), null], [fresh(), fresh(), fresh()]]) await bad({rows});
});
test('single null, undefined or sparse hole is malformed rather than missing', B, async () => {
  for (const rows of [[null], [undefined], new Array(1)]) await bad({rows});
});
test('required array index accessor is never invoked', B, async () => {
  let effects = 0; const rows = new Array(1); Object.defineProperty(rows, '0', {get() {effects++; throw Error(SECRET);}}); await bad({rows}); assert.equal(effects, 0);
});
test('row must be plain data and never a Proxy, array or class instance', B, async () => {
  class Row {constructor() {Object.assign(this, fresh());}}
  let effects = 0; const proxy = new Proxy(fresh(), {getPrototypeOf() {effects++; throw Error(SECRET);}, getOwnPropertyDescriptor() {effects++; throw Error(SECRET);}});
  for (const row of [[], true, 1, 'row', new Row(), Object.create(fresh()), proxy, revoked(fresh())]) await bad({rows: [row]}); assert.equal(effects, 0);
});
test('each selected field must be present as own data', B, async () => {
  for (const key of FIELDS) {const row = fresh(); delete row[key]; await bad({rows: [row]});}
});
test('required field accessors and setters run no user code', B, async () => {
  let effects = 0; for (const key of FIELDS) for (const descriptor of [{get() {effects++; throw Error(SECRET);}}, {set() {effects++;}}]) {const row = fresh(); Object.defineProperty(row, key, descriptor); await bad({rows: [row]});} assert.equal(effects, 0);
});
test('foreign owner and wrong expression ID both fail even with a valid Date', B, async () => {
  await bad({rows: [fresh({ownerId: 'other'})]}); await bad({rows: [fresh({sessionId: 'other'})]});
});
test('returned identity values must exactly match valid bound values', B, async () => {
  for (const key of ['sessionId', 'ownerId']) for (const value of ['', 'x'.repeat(101), 'x\n', null, undefined, 1, {}, new String('x')]) await bad({rows: [fresh({[key]: value})]});
});
test('createdAt requires a finite intrinsic Date rather than number or string', B, async () => {
  for (const value of [undefined, null, AT, String(AT), new Date(NaN), new Date(Infinity), new Date(MAX + 1), Object.create(Date.prototype), Date.prototype, {}, [], new Proxy(new Date(AT), {}), revoked(new Date(AT))]) await bad({rows: [fresh({createdAt: value})]});
});
test('Date subclasses and null-prototype Dates retain their intrinsic value', B, async () => {
  class ValidDate extends Date {} const noPrototype = new Date(AT); Object.setPrototypeOf(noPrototype, null);
  for (const createdAt of [new ValidDate(AT), noPrototype]) assert.deepEqual(await fixture({rows: [fresh({createdAt})]}).reader.findForOwner(ID, OWNER), expected());
});
test('Date instance coercion and getTime overrides are ignored', B, async () => {
  let effects = 0; const createdAt = new Date(AT); for (const key of ['getTime', 'toISOString', 'toString', 'valueOf', Symbol.toPrimitive]) Object.defineProperty(createdAt, key, {get() {effects++; throw Error(SECRET);}});
  assert.deepEqual(await fixture({rows: [fresh({createdAt})]}).reader.findForOwner(ID, OWNER), expected()); assert.equal(effects, 0);
});
test('intrinsic Date epoch and supported extreme boundaries preserve integers', B, async () => {
  for (const at of [-MAX, -1, 0, 1, MAX]) assert.deepEqual(await fixture({rows: [fresh({createdAt: new Date(at)})]}).reader.findForOwner(ID, OWNER), expected({createdAt: at}));
});
test('unselected driver columns and envelope metadata are neither read nor copied', B, async () => {
  let effects = 0; const row = fresh(), rows = [row], result = {rows};
  for (const target of [row, rows, result]) for (const key of ['content', 'token', 'password_hash', 'command', 'rowCount', Symbol.iterator]) Object.defineProperty(target, key, {get() {effects++; throw Error(SECRET);}});
  assert.deepEqual(await fixture(result).reader.findForOwner(ID, OWNER), expected()); assert.equal(effects, 0);
});
test('frozen nonenumerable own fields on null-prototype rows are accepted', B, async () => {
  const original = fresh(), row = Object.create(null); for (const key of FIELDS) Object.defineProperty(row, key, {value: original[key]});
  assert.deepEqual(await fixture(Object.freeze({rows: Object.freeze([Object.freeze(row)])})).reader.findForOwner(ID, OWNER), expected());
});
test('stored session is detached and frozen after driver data mutates', B, async () => {
  const row = fresh(), date = row.createdAt, rows = [row], f = fixture({rows}); const stored = await f.reader.findForOwner(ID, OWNER);
  row.sessionId = 'changed'; row.ownerId = 'other'; date.setTime(0); rows[0] = null;
  assert.deepEqual(stored, expected()); assert(Object.isFrozen(stored)); assert.deepEqual(Reflect.ownKeys(stored), FIELDS);
});
test('repeated reads remain one parameterized SELECT each with fresh values', B, async () => {
  const calls = [], database = {query(text, values) {calls.push({text, values}); return Promise.resolve({rows: [fresh({sessionId: values[0], ownerId: values[1]})]});}};
  const reader = createPgExpressionSessionReader(database); await reader.findForOwner(ID, OWNER); await reader.findForOwner('expression_B', 'owner_B');
  assert.equal(calls.length, 2); assert.notEqual(calls[0].values, calls[1].values); assert.deepEqual(calls.map(call => call.values), [[ID, OWNER], ['expression_B', 'owner_B']]); assert(calls.every(call => call.text === SQL));
});
test('overlapping reads keep each requested expression and owner separate', B, async () => {
  const releases = [], database = {query(text, values) {assert.equal(text, SQL); return new Promise(resolve => releases.push(() => resolve({rows: [fresh({sessionId: values[0], ownerId: values[1]})]})));}};
  const reader = createPgExpressionSessionReader(database), first = reader.findForOwner(ID, OWNER), second = reader.findForOwner('expression_B', 'owner_B');
  assert.equal(releases.length, 2); releases[1](); releases[0](); assert.deepEqual(await first, expected()); assert.deepEqual(await second, expected({sessionId: 'expression_B', ownerId: 'owner_B'}));
});
