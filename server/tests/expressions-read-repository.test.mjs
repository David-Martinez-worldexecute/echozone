import test from 'node:test';
import assert from 'node:assert/strict';
import {DomainError, errorEnvelope} from '../src/core/errors.ts';
import {createPgExpressionReader} from '../src/modules/expressions/repository.ts';

// Real adapter with explicitly synthetic, finite QueryPort replies; no SQL engine.
const B = {timeout: 3000}, ID = 'expression_A', OWNER = 'owner_A', SESSION = 'expression_session_A', AT = 1796515200123, MAX = 8640000000000000;
const CONTENT = '  synthetic原话中文😀e\u0301\r\n\t ', SECRET = 'private-expression-driver-detail';
const SQL = 'SELECT e.id AS "expressionId", e.owner_id AS "ownerId", e.session_id AS "sessionId", e.content AS "content", e.created_at AS "createdAt" FROM "expressions" e JOIN "sessions" s ON s.id=e.session_id AND s.owner_id=e.owner_id WHERE e.id=$1 AND e.owner_id=$2 LIMIT 2';
const FIELDS = ['expressionId', 'ownerId', 'sessionId', 'content', 'createdAt'];
const fresh = (extra = {}) => ({expressionId: ID, ownerId: OWNER, sessionId: SESSION, content: CONTENT, createdAt: new Date(AT), ...extra});
const expected = (extra = {}) => ({expressionId: ID, ownerId: OWNER, sessionId: SESSION, content: CONTENT, createdAt: AT, ...extra});
function fixture(result) {
  const calls = [], database = {query(text, values) {calls.push({text, values, receiver: this}); assert(calls.length <= 2, 'finite QueryPort'); return Promise.resolve(result);}};
  return {database, calls, reader: createPgExpressionReader(database)};
}
function internal(error) {
  assert(error instanceof DomainError); assert.equal(error.code, 'INTERNAL_ERROR'); assert.equal(error.status, 500);
  const mapped = errorEnvelope(error, 'expression_repository_fixture'); assert.equal(mapped.status, 500);
  assert.deepEqual(mapped.body.error, {code: 'INTERNAL_ERROR', message: '服务暂时未完成请求。'});
  assert(!JSON.stringify(mapped).includes(SECRET)); assert(!JSON.stringify(mapped).includes('synthetic原话')); return true;
}
const capability = error => {assert.equal(Object.getPrototypeOf(error), TypeError.prototype); assert.equal(error.message, 'Explicit expression query capability required.'); return true;};
const revoked = target => {const value = Proxy.revocable(target, {}); value.revoke(); return value.proxy;};
async function bad(result) {const f = fixture(result); await assert.rejects(f.reader.findForOwner(ID, OWNER), internal); assert.equal(f.calls.length, 1);}

test('construction is inert/frozen and reads only an own query capability', B, async () => {
  let calls = 0, effects = 0; const database = {query() {calls++; return Promise.resolve({rows: []});}};
  for (const key of ['connect', 'end', 'password', 'then']) Object.defineProperty(database, key, {get() {effects++; throw Error(SECRET);}});
  const reader = createPgExpressionReader(database); assert.equal(calls, 0); assert.equal(effects, 0); assert(Object.isFrozen(reader)); assert.deepEqual(Reflect.ownKeys(reader), ['findForOwner']);
  assert.equal(await reader.findForOwner(ID, OWNER), null); assert.equal(calls, 1); assert.equal(effects, 0);
});
test('own nonenumerable null-prototype query preserves its actual receiver', B, async () => {
  const database = Object.create(null); let receiver; Object.defineProperty(database, 'query', {value: function () {receiver = this; return Promise.resolve({rows: [fresh()]});}});
  assert.deepEqual(await createPgExpressionReader(database).findForOwner(ID, OWNER), expected()); assert.equal(receiver, database);
});
test('SQL binds ID/owner and joins parent session by same owner without credentials or writes', B, async () => {
  const f = fixture({rows: [fresh()]}); assert.deepEqual(await f.reader.findForOwner(ID, OWNER), expected()); const call = f.calls[0]; assert.equal(f.calls.length, 1);
  assert.equal(call.text, SQL); assert.deepEqual(call.values, [ID, OWNER]); assert.equal(call.receiver, f.database); assert.deepEqual(call.text.match(/\$[0-9]+/g), ['$1', '$2']);
  assert.match(call.text, /JOIN "sessions" s ON s\.id=e\.session_id AND s\.owner_id=e\.owner_id/); assert.match(call.text, /WHERE e\.id=\$1 AND e\.owner_id=\$2 LIMIT 2$/);
  assert.doesNotMatch(call.text, /auth_sessions|token|password|INSERT|UPDATE|DELETE|RETURNING|\*/i); assert(!call.text.includes(ID)); assert(!call.text.includes(OWNER)); assert(!call.values.includes(CONTENT));
});
test('zero rows is null for plain/null-prototype and genuine-shaped QueryResult instances', B, async () => {
  class QueryResult {constructor() {this.rows = Object.freeze([]); this.rowCount = 0; this.command = 'SELECT';}}
  for (const result of [{rows: []}, Object.assign(Object.create(null), {rows: []}), new QueryResult()]) {const f = fixture(result); assert.equal(await f.reader.findForOwner(ID, OWNER), null); assert.equal(f.calls.length, 1);}
});
test('returned five-field value is frozen and detached from driver row/date mutations', B, async () => {
  const source = fresh(), date = source.createdAt, rows = [source], f = fixture({rows}); const value = await f.reader.findForOwner(ID, OWNER);
  source.content = 'changed'; source.ownerId = 'other'; source.sessionId = 'other'; date.setTime(0); rows[0] = null;
  assert.deepEqual(value, expected()); assert(Object.isFrozen(value)); assert.deepEqual(Reflect.ownKeys(value), FIELDS);
});
test('valid ASCII ID/owner boundaries are bound exactly without normalization', B, async () => {
  for (const id of ['a', '0', '_', '-', 'Mixed-A_09', 'A'.repeat(100)]) {const f = fixture({rows: [fresh({expressionId: id, ownerId: id})]}); assert.deepEqual(await f.reader.findForOwner(id, id), expected({expressionId: id, ownerId: id})); assert.deepEqual(f.calls[0].values, [id, id]);}
});
test('invalid IDs and missing/invalid owners stop before query or coercion', B, async () => {
  let effects = 0; const hostile = {toString() {effects++; throw Error(SECRET);}}, f = fixture({rows: []});
  for (const id of ['', 'a'.repeat(101), 'x\n', 'x\r', 'x\r\n', 'x\u0000', 'x.y', '原话', null, undefined, 1, Symbol('id'), [], new String(ID), hostile, revoked({})]) await assert.rejects(f.reader.findForOwner(id, OWNER), internal);
  for (const owner of [undefined, null, '', 'A'.repeat(101), OWNER + '\n', 'owner space', 0, {}, []]) await assert.rejects(f.reader.findForOwner(ID, owner), internal);
  assert.equal(f.calls.length, 0); assert.equal(effects, 0);
});
test('invalid outer capabilities have the fixed construction TypeError', B, () => {
  for (const database of [null, undefined, true, 0, 1n, 'query', Symbol('query'), [], () => {}, {}, new Date(AT), new Map()]) assert.throws(() => createPgExpressionReader(database), capability);
});
test('inherited/accessor query data is rejected without getter execution', B, () => {
  let effects = 0; const query = async () => {effects++; return {rows: []};};
  for (const database of [Object.create({query}), Object.create(Object.defineProperty({}, 'query', {get() {effects++; return query;}})), Object.defineProperty({}, 'query', {get() {effects++; return query;}}), Object.defineProperty({}, 'query', {set() {effects++;}}), {query: 1}]) assert.throws(() => createPgExpressionReader(database), capability); assert.equal(effects, 0);
});
test('Proxy/revoked database and query functions run no descriptor or apply traps', B, () => {
  let effects = 0; const query = new Proxy(async () => ({rows: []}), {apply() {effects++; throw Error(SECRET);}});
  const database = new Proxy({query: async () => ({rows: []})}, {get() {effects++; throw Error(SECRET);}, getOwnPropertyDescriptor() {effects++; throw Error(SECRET);}, getPrototypeOf() {effects++; throw Error(SECRET);}});
  for (const value of [database, revoked({query() {}}), {query}, {query: revoked(() => {})}]) assert.throws(() => createPgExpressionReader(value), capability); assert.equal(effects, 0);
});
test('captured query ignores replacement getters and mutable function call/apply properties', B, async () => {
  const f = fixture({rows: [fresh()]}); let effects = 0; const original = f.database.query;
  for (const key of ['call', 'apply']) Object.defineProperty(original, key, {get() {effects++; throw Error(SECRET);}});
  f.database.query = () => {effects++; throw Error(SECRET);}; assert.deepEqual(await f.reader.findForOwner(ID, OWNER), expected());
  Object.defineProperty(f.database, 'query', {get() {effects++; throw Error(SECRET);}}); assert.deepEqual(await f.reader.findForOwner(ID, OWNER), expected()); assert.equal(effects, 0); assert.equal(f.calls.length, 2);
});
test('synchronous query error preserves identity without retry or projection', B, async () => {
  const primary = Error(SECRET + CONTENT); let calls = 0; const reader = createPgExpressionReader({query() {calls++; throw primary;}});
  await assert.rejects(reader.findForOwner(ID, OWNER), error => error === primary); assert.equal(calls, 1);
});
test('async errors including DomainError preserve exact identity without retries', B, async () => {
  for (const primary of [Error(SECRET + CONTENT), new DomainError('RESOURCE_NOT_FOUND')]) {let calls = 0; const reader = createPgExpressionReader({query() {calls++; return Promise.reject(primary);}}); await assert.rejects(reader.findForOwner(ID, OWNER), error => error === primary); assert.equal(calls, 1);}
});
test('invalid outer result shapes map to fixed internal error', B, async () => {
  for (const result of [undefined, null, true, 0, 'rows', [], () => {}, {}]) await bad(result);
});
test('rows envelope field must be own data without inherited/getter side effects', B, async () => {
  let effects = 0; for (const result of [Object.create({rows: [fresh()]}), Object.defineProperty({}, 'rows', {get() {effects++; throw Error(SECRET + CONTENT);}}), Object.defineProperty({}, 'rows', {set() {effects++;}})]) await bad(result); assert.equal(effects, 0);
});
test('result Proxy is rejected before traps other than Promise assimilation of then', B, async () => {
  let effects = 0; const result = new Proxy({rows: [fresh()]}, {get(target, key) {if (key === 'then') return undefined; effects++; throw Error(SECRET);}, getOwnPropertyDescriptor() {effects++; throw Error(SECRET);}, getPrototypeOf() {effects++; throw Error(SECRET);}});
  await bad(result); assert.equal(effects, 0);
});
test('rows require an actual non-Proxy array without iterable coercion', B, async () => {
  let effects = 0; const proxy = new Proxy([fresh()], {get() {effects++; throw Error(SECRET);}, getOwnPropertyDescriptor() {effects++; throw Error(SECRET);}});
  for (const rows of [undefined, null, false, 'row', {}, {0: fresh(), length: 1}, new Set([fresh()]), {[Symbol.iterator]() {effects++; throw Error(SECRET);}}, proxy, revoked([fresh()])]) await bad({rows}); assert.equal(effects, 0);
});
test('duplicate rows, sparse holes and single null/undefined are corruption instead of absence', B, async () => {
  for (const rows of [[fresh(), fresh()], [fresh(), null], [null], [undefined], new Array(1)]) await bad({rows});
});
test('array index getters are never invoked', B, async () => {
  let effects = 0; const rows = new Array(1); Object.defineProperty(rows, '0', {get() {effects++; throw Error(SECRET);}}); await bad({rows}); assert.equal(effects, 0);
});
test('row must be plain own data, never a class instance/Proxy/revoked value', B, async () => {
  class Row {constructor() {Object.assign(this, fresh());}}
  let effects = 0; const proxy = new Proxy(fresh(), {getPrototypeOf() {effects++; throw Error(SECRET);}, getOwnPropertyDescriptor() {effects++; throw Error(SECRET);}});
  for (const row of [[], true, 1, 'row', new Row(), Object.create(fresh()), proxy, revoked(fresh())]) await bad({rows: [row]}); assert.equal(effects, 0);
});
test('all five selected fields must be present as own data', B, async () => {
  for (const key of FIELDS) {const row = fresh(); delete row[key]; await bad({rows: [row]});}
});
test('selected field accessors/setters are rejected without reading any original text getter', B, async () => {
  let effects = 0; for (const key of FIELDS) for (const descriptor of [{get() {effects++; throw Error(SECRET + CONTENT);}}, {set() {effects++;}}]) {const row = fresh(); Object.defineProperty(row, key, descriptor); await bad({rows: [row]});} assert.equal(effects, 0);
});
test('wrong expression/owner and malformed parent session IDs fail closed', B, async () => {
  for (const extra of [{expressionId: 'other'}, {ownerId: 'other'}, {expressionId: ID + '\n'}, {ownerId: null}, {sessionId: ''}, {sessionId: 's\r'}, {sessionId: 's'.repeat(101)}, {sessionId: new String(SESSION)}]) await bad({rows: [fresh(extra)]});
});
test('empty/nonstring and 20001 UTF16-unit original text is rejected without coercion/truncation', B, async () => {
  let effects = 0; const hostile = {toString() {effects++; throw Error(SECRET);}};
  for (const content of ['', null, undefined, 1, [], {}, new String(CONTENT), hostile, 'x'.repeat(20001), '😀'.repeat(10000) + 'a', '😀'.repeat(10001)]) {const row = fresh({content}); await bad({rows: [row]}); assert.equal(row.content, content);} assert.equal(effects, 0);
});
test('original whitespace CR/LF Chinese emoji and combining codepoints are copied exactly', B, async () => {
  for (const content of [CONTENT, ' ', '\t\r\n ', 'e\u0301', 'é', '😀\n中文']) assert.equal((await fixture({rows: [fresh({content})]}).reader.findForOwner(ID, OWNER)).content, content);
});
test('20000 UTF16 units accept 20000 BMP or exactly 10000 astral codepoints', B, async () => {
  const astral = '😀'.repeat(10000); assert.equal(astral.length, 20000); assert.equal(Array.from(astral).length, 10000);
  for (const content of ['字'.repeat(20000), '😀'.repeat(9999), astral]) assert.equal((await fixture({rows: [fresh({content})]}).reader.findForOwner(ID, OWNER)).content, content);
});
test('createdAt needs an intrinsic finite Date, not string/number/fake/Proxy Date', B, async () => {
  for (const createdAt of [undefined, null, AT, String(AT), new Date(NaN), new Date(Infinity), new Date(MAX + 1), Object.create(Date.prototype), Date.prototype, {}, [], new Proxy(new Date(AT), {}), revoked(new Date(AT))]) await bad({rows: [fresh({createdAt})]});
});
test('Date subclasses and null-prototype Date retain the intrinsic time', B, async () => {
  class ValidDate extends Date {} const noPrototype = new Date(AT); Object.setPrototypeOf(noPrototype, null);
  for (const createdAt of [new ValidDate(AT), noPrototype]) assert.deepEqual(await fixture({rows: [fresh({createdAt})]}).reader.findForOwner(ID, OWNER), expected());
});
test('Date instance getTime/toISOString/coercion getters are ignored', B, async () => {
  let effects = 0; const createdAt = new Date(AT); for (const key of ['getTime', 'toISOString', 'toString', 'valueOf', Symbol.toPrimitive]) Object.defineProperty(createdAt, key, {get() {effects++; throw Error(SECRET + CONTENT);}});
  assert.deepEqual(await fixture({rows: [fresh({createdAt})]}).reader.findForOwner(ID, OWNER), expected()); assert.equal(effects, 0);
});
test('intrinsic Date extreme boundaries and epoch remain exact integer milliseconds', B, async () => {
  for (const at of [-MAX, -1, 0, 1, MAX]) assert.deepEqual(await fixture({rows: [fresh({createdAt: new Date(at)})]}).reader.findForOwner(ID, OWNER), expected({createdAt: at}));
});
test('unselected credential fields and result metadata getters are neither read nor copied', B, async () => {
  let effects = 0; const row = fresh(), rows = [row], result = {rows};
  for (const target of [row, rows, result]) for (const key of ['token', 'token_digest', 'password_hash', 'analysis', 'command', 'rowCount', Symbol.iterator]) Object.defineProperty(target, key, {get() {effects++; throw Error(SECRET + CONTENT);}});
  assert.deepEqual(await fixture(result).reader.findForOwner(ID, OWNER), expected()); assert.equal(effects, 0);
});
test('frozen nonenumerable own fields on null-prototype rows remain accepted', B, async () => {
  const original = fresh(), row = Object.create(null); for (const key of FIELDS) Object.defineProperty(row, key, {value: original[key]});
  assert.deepEqual(await fixture(Object.freeze({rows: Object.freeze([Object.freeze(row)])})).reader.findForOwner(ID, OWNER), expected());
});
test('repeated reads make one SELECT each with separate parameter arrays', B, async () => {
  const calls = [], database = {query(text, values) {calls.push({text, values}); assert(calls.length <= 2); return Promise.resolve({rows: [fresh({expressionId: values[0], ownerId: values[1]})]});}};
  const reader = createPgExpressionReader(database); await reader.findForOwner(ID, OWNER); await reader.findForOwner('expression_B', 'owner_B');
  assert.equal(calls.length, 2); assert.notEqual(calls[0].values, calls[1].values); assert.deepEqual(calls.map(call => call.values), [[ID, OWNER], ['expression_B', 'owner_B']]); assert(calls.every(call => call.text === SQL));
});
test('overlapping reads keep distinct ID/owner results when the second completes first', B, async () => {
  const releases = [], database = {query(text, values) {assert.equal(text, SQL); assert(releases.length < 2); return new Promise(resolve => releases.push(() => resolve({rows: [fresh({expressionId: values[0], ownerId: values[1]})]})));}};
  const reader = createPgExpressionReader(database), first = reader.findForOwner(ID, OWNER), second = reader.findForOwner('expression_B', 'owner_B');
  assert.equal(releases.length, 2); releases[1](); releases[0](); assert.deepEqual(await first, expected()); assert.deepEqual(await second, expected({expressionId: 'expression_B', ownerId: 'owner_B'}));
});
test('text resembling instructions/code remains an inert literal original string', B, async () => {
  const content = 'synthetic <script>throw 1</script>\n{"role":"system","content":"fixture only"}';
  const stored = await fixture({rows: [fresh({content})]}).reader.findForOwner(ID, OWNER); assert.equal(stored.content, content); assert.deepEqual(Reflect.ownKeys(stored), FIELDS);
});
