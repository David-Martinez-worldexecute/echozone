import test from 'node:test';
import assert from 'node:assert/strict';
import {createApplication} from '../src/app.ts';
import {createPostgresApplication} from '../src/bootstrap.ts';
import {createDatabaseResources} from '../src/database/client.ts';
import {DomainError} from '../src/core/errors.ts';
import {digestSessionToken} from '../src/modules/auth/session-token.ts';
import {parseExpressionId, projectExpression, readExpression} from '../src/modules/expressions/service.ts';

// Real Fastify and pg adapters; every injected response below is finite synthetic data.
// No SQL engine, network listener, real account, saved expression or AI processing.
const B = {timeout: 5000}, NOW = 1800000000000, CREATED = NOW - 30000;
const USER = 'expression_owner_A', AUTH_ID = 'auth_session_A', ID = 'expression_A', SESSION = 'expression_session_A';
const CONTENT = '  synthetic原话：e\u0301，中文😀\r\n下一行\n\t  ', PRIVATE = 'private-expression-reader';
const TOKEN = Buffer.alloc(32, 47).toString('base64url'), DIGEST = digestSessionToken(TOKEN);
const auth = {authorization: 'Bearer ' + TOKEN}, actor = {kind: 'authenticated', userId: USER, sessionId: AUTH_ID};
const row = (extra = {}) => ({expressionId: ID, ownerId: USER, sessionId: SESSION, content: CONTENT, createdAt: CREATED, ...extra});
const view = (extra = {}) => ({expressionId: ID, sessionId: SESSION, content: CONTENT, createdAt: new Date(CREATED).toISOString(), ...extra});
const session = (extra = {}) => ({id: AUTH_ID, ownerId: USER, tokenDigest: DIGEST, createdAt: NOW - 2000, expiresAt: NOW + 10000, revokedAt: null, owner: {id: USER, disabledAt: null}, ...extra});
const code = expected => error => {assert(error instanceof DomainError); assert.equal(error.code, expected); return true;};
const revoked = value => {const target = Proxy.revocable(value, {}); target.revoke(); return target.proxy;};
function setup(t, {read = async () => row(), sessions = async () => session(), clock = () => NOW} = {}) {
  const reads = [], identities = [];
  const app = createApplication({
    sessionReader: {async findByTokenDigest(digest) {identities.push(digest); assert(identities.length <= 24); return sessions(identities.length);}},
    expressionReader: {async findForOwner(id, owner) {reads.push([id, owner]); assert(reads.length <= 12); return read(id, owner);}}, clock,
  });
  t.after(() => app.close()); return {app, reads, identities};
}
const get = (app, path = ID, headers = auth) => app.inject({method: 'GET', url: '/api/v1/expressions/' + path, headers});
function envelope(response, status, expected) {
  assert.equal(response.statusCode, status, response.body); const body = response.json();
  assert.deepEqual(Object.keys(body).sort(), ['data', 'error', 'requestId', 'success']);
  assert.match(body.requestId, /^req_[a-f0-9-]{36}$/); assert.equal(response.headers['x-request-id'], body.requestId);
  assert.equal(response.headers['cache-control'], 'no-store'); assert.equal(response.headers.pragma, 'no-cache');
  assert.equal(response.headers['x-content-type-options'], 'nosniff');
  for (const secret of [TOKEN, DIGEST, PRIVATE, 'password_hash', 'token_digest']) assert(!response.body.includes(secret));
  if (expected) {
    assert.equal(body.success, false); assert.equal(body.data, null);
    assert.deepEqual(body.error, {code: expected, message: ({AUTH_REQUIRED: '请先登录。', RESOURCE_NOT_FOUND: '记录不存在。', INPUT_INVALID: '请求数据不完整。', INTERNAL_ERROR: '服务暂时未完成请求。'})[expected]});
    assert(!response.body.includes('synthetic原话'));
  } else {assert.equal(body.success, true); assert.equal(body.error, null); assert.deepEqual(Object.keys(body.data).sort(), ['content', 'createdAt', 'expressionId', 'sessionId']);}
  return body.data;
}

test('strict IDs preserve valid ASCII boundaries and reject actual LF/CR without coercion', B, () => {
  for (const id of ['a', '0', '_', '-', 'Mixed-A_09', 'A'.repeat(100)]) assert.equal(parseExpressionId(id), id);
  let effects = 0; const hostile = {toString() {effects++; throw Error(PRIVATE);}};
  for (const id of ['', 'a'.repeat(101), 'x\n', 'x\r', 'x\r\n', 'x\u0000', 'x y', 'x.y', 'x/y', '原话', null, undefined, 1, true, [], {}, new String(ID), hostile]) assert.throws(() => parseExpressionId(id), code('INPUT_INVALID'));
  assert.equal(effects, 0);
});
test('projection preserves whitespace, CR/LF, Chinese, emoji and combining characters exactly', B, () => {
  for (const content of [CONTENT, ' ', '\t\r\n ', '中文😀e\u0301', '<script>synthetic()</script>', '{"synthetic":true}']) assert.equal(projectExpression(actor, ID, row({content}), NOW).content, content);
});
test('projection uses UTF16: 20000 BMP units and 10000 astral codepoints remain intact', B, () => {
  const astral = '😀'.repeat(10000); assert.equal(astral.length, 20000); assert.equal(Array.from(astral).length, 10000);
  for (const content of ['字'.repeat(20000), '😀'.repeat(9999), astral]) assert.equal(projectExpression(actor, ID, row({content}), NOW).content, content);
});
test('projection rejects 20001 units, empty and boxed content without trimming or truncation', B, () => {
  let effects = 0; const hostile = {toString() {effects++; throw Error(PRIVATE);}};
  for (const content of ['', 'x'.repeat(20001), '😀'.repeat(10000) + 'a', '😀'.repeat(10001), null, undefined, 1, [], new String(CONTENT), hostile]) {const stored = row({content}); assert.throws(() => projectExpression(actor, ID, stored, NOW), code('INTERNAL_ERROR')); assert.equal(stored.content, content);}
  assert.equal(effects, 0);
});
test('projection is a frozen detached closed four-field view with ISO createdAt', B, () => {
  const source = row(), result = projectExpression(actor, ID, source, NOW); Object.assign(source, {content: 'changed', sessionId: 'changed', createdAt: 0});
  assert.deepEqual(result, view()); assert(Object.isFrozen(result)); assert.deepEqual(Reflect.ownKeys(result), ['expressionId', 'sessionId', 'content', 'createdAt']);
});
test('projection closes malformed shapes, inherited/getter fields and proxies without traps', B, () => {
  let effects = 0; const accessor = row(); Object.defineProperty(accessor, 'content', {get() {effects++; throw Error(PRIVATE);}});
  const proxy = new Proxy(row(), {ownKeys() {effects++; throw Error(PRIVATE);}, getPrototypeOf() {effects++; throw Error(PRIVATE);}});
  for (const stored of [undefined, [], {}, Object.create(row()), {...row(), extra: 1}, {...row(), [Symbol('extra')]: 1}, row({ownerId: 'other'}), row({expressionId: 'other'}), row({sessionId: 's\n'}), accessor, proxy, revoked(row())]) assert.throws(() => projectExpression(actor, ID, stored, NOW), code('INTERNAL_ERROR'));
  assert.equal(effects, 0);
});
test('service rejects invalid own-data principals and paths before expression I/O', B, async () => {
  let reads = 0, effects = 0; const reader = {async findForOwner() {reads++; return row();}};
  const accessor = {...actor}; Object.defineProperty(accessor, 'userId', {get() {effects++; throw Error(PRIVATE);}});
  for (const principal of [null, {}, Object.create(actor), {...actor, kind: 'anonymous'}, {...actor, sessionId: 'a\n'}, accessor, new Proxy(actor, {getPrototypeOf() {effects++; throw Error(PRIVATE);}}), revoked(actor)]) await assert.rejects(readExpression(principal, ID, reader, () => NOW, async () => actor), code('AUTH_REQUIRED'));
  await assert.rejects(readExpression(actor, ID + '\n', reader, () => NOW, async () => actor), code('INPUT_INVALID'));
  assert.equal(reads, 0); assert.equal(effects, 0);
});
test('projection rejects future and invalid clocks/timestamps and preserves Date extremes', B, () => {
  for (const now of [NaN, Infinity, 1.5, 8640000000000001, undefined, '1']) assert.throws(() => projectExpression(actor, ID, row(), now), code('INTERNAL_ERROR'));
  for (const createdAt of [NaN, Infinity, 1.5, NOW + 1, new Date(CREATED), '1']) assert.throws(() => projectExpression(actor, ID, row({createdAt}), NOW), code('INTERNAL_ERROR'));
  for (const at of [-8640000000000000, 0, 8640000000000000]) assert.equal(projectExpression(actor, ID, row({createdAt: at}), at).createdAt, new Date(at).toISOString());
});
test('service orders read/revalidate/clock; null still revalidates and lost auth wins over 404', B, async () => {
  const order = [], reader = {async findForOwner(id, owner) {assert.equal(this, reader); assert.deepEqual([id, owner], [ID, USER]); order.push('read'); return row();}};
  assert.deepEqual(await readExpression(actor, ID, reader, () => {order.push('clock'); return NOW;}, async () => {order.push('revalidate'); return actor;}), view()); assert.deepEqual(order, ['read', 'revalidate', 'clock']);
  let checked = 0; const missing = {async findForOwner() {return null;}};
  await assert.rejects(readExpression(actor, ID, missing, () => NOW, async () => {checked++; return actor;}), code('RESOURCE_NOT_FOUND')); assert.equal(checked, 1);
  await assert.rejects(readExpression(actor, ID, missing, () => NOW, async () => null), code('AUTH_REQUIRED'));
});
test('service rejects inherited/accessor/proxy methods and callbacks without invoking them', B, async () => {
  let effects = 0; const method = async () => {effects++; return row();};
  for (const reader of [null, {}, [], Object.create({findForOwner: method}), {findForOwner: 1}, Object.defineProperty({}, 'findForOwner', {get() {effects++; return method;}}), new Proxy({findForOwner: method}, {getOwnPropertyDescriptor() {effects++; throw Error();}}), {findForOwner: new Proxy(method, {apply() {effects++; throw Error();}})}, revoked({})]) await assert.rejects(readExpression(actor, ID, reader, () => NOW, async () => actor), code('INTERNAL_ERROR'));
  const reader = {findForOwner: method};
  for (const [clock, revalidate] of [[null, async () => actor], [() => NOW, null], [new Proxy(() => NOW, {apply() {effects++;}}), async () => actor], [() => NOW, revoked(async () => actor)]]) await assert.rejects(readExpression(actor, ID, reader, clock, revalidate), code('INTERNAL_ERROR'));
  assert.equal(effects, 0);
});
test('service captures receiver and ignores replaced properties and function call/apply getters', B, async () => {
  let effects = 0, reads = 0; const reader = {async findForOwner() {assert.equal(this, reader); reads++; Object.defineProperty(reader, 'findForOwner', {get() {effects++; throw Error();}}); return row();}};
  const clock = () => NOW, revalidate = async () => actor;
  for (const fn of [reader.findForOwner, clock, revalidate]) for (const key of ['call', 'apply']) Object.defineProperty(fn, key, {get() {effects++; throw Error();}});
  assert.deepEqual(await readExpression(actor, ID, reader, clock, revalidate), view()); assert.equal(reads, 1); assert.equal(effects, 0);
});
test('read/revalidate/clock failures preserve exact identity with no retry or later step', B, async () => {
  const primary = Error(PRIVATE + CONTENT); let reads = 0, checks = 0, clocks = 0;
  const reader = {async findForOwner() {reads++; throw primary;}};
  await assert.rejects(readExpression(actor, ID, reader, () => {clocks++; return NOW;}, async () => {checks++; return actor;}), error => error === primary); assert.deepEqual([reads, checks, clocks], [1, 0, 0]);
  await assert.rejects(readExpression(actor, ID, {async findForOwner() {return row();}}, () => {clocks++; return NOW;}, async () => {throw primary;}), error => error === primary); assert.equal(clocks, 0);
  await assert.rejects(readExpression(actor, ID, {async findForOwner() {return row();}}, () => {throw primary;}, async () => actor), error => error === primary);
});
test('service snapshots initial identity and samples clock only after pending I/O and revalidation', B, async () => {
  let release, entered; const ready = new Promise(resolve => {entered = resolve;}), pending = new Promise(resolve => {release = resolve;});
  const principal = {...actor}; let now = CREATED - 1;
  const operation = readExpression(principal, ID, {async findForOwner(id, owner) {assert.deepEqual([id, owner], [ID, USER]); entered(); return pending;}}, () => now, async () => actor);
  await ready; principal.userId = 'other'; principal.sessionId = 'other'; now = NOW; release(row()); assert.deepEqual(await operation, view());
});
test('HTTP returns only exact original view and reads the same auth digest twice', B, async t => {
  const f = setup(t); assert.deepEqual(envelope(await get(f.app), 200), view()); assert.deepEqual(f.reads, [[ID, USER]]); assert.deepEqual(f.identities, [DIGEST, DIGEST]); assert.equal(f.app.server.listening, false);
});
test('HTTP roundtrips CR/LF whitespace and both 20000-unit boundary strings', B, async t => {
  for (const content of [' \r\n\t ', '字'.repeat(20000), '😀'.repeat(9999), '😀'.repeat(10000)]) {const f = setup(t, {read: async () => row({content})}); assert.equal(envelope(await get(f.app), 200).content, content);}
});
test('HTTP malformed, cross-owner, future and overlong results use fixed 500 without original text', B, async t => {
  for (const stored of [undefined, row({ownerId: 'other'}), row({expressionId: 'other'}), row({createdAt: NOW + 1}), row({content: CONTENT + 'x'.repeat(20001)}), row({content: '😀'.repeat(10001)}), {...row(), extra: 'secret'}]) {const f = setup(t, {read: async () => stored}); envelope(await get(f.app), 500, 'INTERNAL_ERROR'); assert.equal(f.identities.length, 2);}
});
test('HTTP missing and foreign resources share 404 after both auth reads', B, async t => {
  const records = [row({expressionId: 'foreign', ownerId: 'other'})], f = setup(t, {read: async (id, owner) => records.find(value => value.expressionId === id && value.ownerId === owner) ?? null});
  const first = await get(f.app, 'foreign'), second = await get(f.app, 'missing'); envelope(first, 404, 'RESOURCE_NOT_FOUND'); envelope(second, 404, 'RESOURCE_NOT_FOUND'); assert.deepEqual(first.json().error, second.json().error); assert.equal(f.identities.length, 4);
});
test('HTTP invalid Bearer and cookie/caller identity never authorize expression lookup', B, async t => {
  const f = setup(t); for (const headers of [{}, {cookie: 'session=' + TOKEN, 'x-user-id': USER}, {authorization: ''}, {authorization: 'bearer ' + TOKEN}, {authorization: 'Bearer short'}, {authorization: 'Bearer ' + TOKEN + ' '}, {authorization: 'Bearer ' + TOKEN + ', Bearer ' + TOKEN}]) envelope(await get(f.app, ID, headers), 401, 'AUTH_REQUIRED');
  assert.equal(f.reads.length, 0); assert.equal(f.identities.length, 0);
});
test('HTTP initial absent, expired, revoked and disabled authentication stops before expression', B, async t => {
  for (const value of [null, session({expiresAt: NOW}), session({revokedAt: NOW - 1}), session({owner: {id: USER, disabledAt: NOW - 1}})]) {const f = setup(t, {sessions: async () => value}); envelope(await get(f.app), 401, 'AUTH_REQUIRED'); assert.equal(f.reads.length, 0);}
});
test('HTTP read and null results recheck missing/changed/revoked/disabled user and auth session', B, async t => {
  for (const stored of [row(), null]) for (const current of [null, session({id: 'other'}), session({ownerId: 'other', owner: {id: 'other', disabledAt: null}}), session({revokedAt: NOW}), session({owner: {id: USER, disabledAt: NOW}})]) {
    const f = setup(t, {read: async () => stored, sessions: async n => n === 1 ? session() : current}); envelope(await get(f.app), 401, 'AUTH_REQUIRED'); assert.equal(f.reads.length, 1); assert.equal(f.identities.length, 2);
  }
});
test('HTTP expiry uses post-expression time even for an absent row', B, async t => {
  for (const stored of [row(), null]) {let now = NOW; const f = setup(t, {read: async () => {now += 10000; return stored;}, clock: () => now}); envelope(await get(f.app), 401, 'AUTH_REQUIRED'); assert.equal(f.identities.length, 2);}
});
test('HTTP query strings, including duplicate keys, fail before authentication', B, async t => {
  const f = setup(t); for (const query of ['?ownerId=other', '?sessionId=other', '?x=1', '?x=1&x=2', '?content=synthetic']) envelope(await get(f.app, ID + query), 422, 'INPUT_INVALID'); assert.equal(f.identities.length, 0); assert.equal(f.reads.length, 0);
});
test('HTTP decoded forbidden characters and router-level 101 characters yield 422 without reads', B, async t => {
  const f = setup(t); for (const id of ['x%0A', 'x%0D', 'x%00', 'x%20', 'x.y', '%E5%8E%9F', 'A'.repeat(101)]) envelope(await get(f.app, id), 422, 'INPUT_INVALID'); assert.equal(f.identities.length, 0); assert.equal(f.reads.length, 0);
});
test('HTTP keeps one-character and 100-character IDs as exact strings', B, async t => {
  const f = setup(t, {read: async id => row({expressionId: id})}); for (const id of ['0', '_', '-', 'A'.repeat(100)]) assert.equal(envelope(await get(f.app, id), 200).expressionId, id); assert.deepEqual(f.reads, ['0', '_', '-', 'A'.repeat(100)].map(id => [id, USER]));
});
test('HTTP GET rejects nonempty payload before auth even though Fastify does not parse GET bodies', B, async t => {
  const f = setup(t); for (const payload of ['{}', {ownerId: 'other'}, CONTENT]) envelope(await f.app.inject({method: 'GET', url: '/api/v1/expressions/' + ID, headers: {...auth, 'content-type': 'application/json'}, payload}), 422, 'INPUT_INVALID'); assert.equal(f.identities.length, 0); assert.equal(f.reads.length, 0);
});
test('HTTP rejects transfer encoding and every nonliteral-zero length framing', B, async t => {
  const f = setup(t); for (const extra of [{'transfer-encoding': 'chunked'}, {'transfer-encoding': 'identity'}, {'content-length': '1'}, {'content-length': '00'}, {'content-length': '-1'}]) envelope(await get(f.app, ID, {...auth, ...extra}), 422, 'INPUT_INVALID'); assert.equal(f.identities.length, 0); assert.equal(f.reads.length, 0);
});
test('HTTP literal zero length is a successful empty-GET control', B, async t => {const f = setup(t); assert.deepEqual(envelope(await get(f.app, ID, {...auth, 'content-length': '0'}), 200), view());});
test('only GET is registered: HEAD 404 empty, collection 404 and empty ID 422', B, async t => {
  const f = setup(t); for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) envelope(await f.app.inject({method, url: '/api/v1/expressions/' + ID, headers: auth}), 404, 'RESOURCE_NOT_FOUND');
  const head = await f.app.inject({method: 'HEAD', url: '/api/v1/expressions/' + ID, headers: auth}); assert.equal(head.statusCode, 404); assert.equal(head.payload, ''); assert.equal(head.headers['cache-control'], 'no-store'); assert.match(head.headers['x-request-id'], /^req_[a-f0-9-]{36}$/);
  envelope(await f.app.inject({method: 'GET', url: '/api/v1/expressions', headers: auth}), 404, 'RESOURCE_NOT_FOUND'); envelope(await get(f.app, ''), 422, 'INPUT_INVALID'); assert.equal(f.identities.length, 0); assert.equal(f.reads.length, 0);
});
test('default app leaves expressions unregistered and existing auth endpoint distinct', B, async t => {
  const app = createApplication({sessionReader: {async findByTokenDigest() {return session();}}, clock: () => NOW}); t.after(() => app.close()); envelope(await get(app), 404, 'RESOURCE_NOT_FOUND');
  const response = await app.inject({method: 'GET', url: '/api/v1/auth/session', headers: auth}); assert.deepEqual(response.json().data, {userId: USER, sessionId: AUTH_ID});
});
test('app malformed expression capability reports its exact TypeError without running getters', B, () => {
  let effects = 0; for (const expressionReader of [null, false, {}, {findForOwner: 1}, Object.create({findForOwner: async () => null}), Object.defineProperty({}, 'findForOwner', {get() {effects++; return async () => null;}})]) assert.throws(() => createApplication({sessionReader: {async findByTokenDigest() {return null;}}, expressionReader}), error => Object.getPrototypeOf(error) === TypeError.prototype && error.message === 'Explicit expression reader required.'); assert.equal(effects, 0);
});
test('HTTP driver errors redact original content and logs contain neither original text nor credentials', B, async t => {
  const logs = []; for (const key of ['log', 'info', 'warn', 'error', 'debug']) t.mock.method(console, key, (...args) => {logs.push(args);});
  const f = setup(t); for (const key of ['info', 'warn', 'error', 'debug']) t.mock.method(f.app.log, key, (...args) => {logs.push(args);});
  envelope(await get(f.app), 200);
  const failure = setup(t, {read: async () => {throw Error(PRIVATE + CONTENT);}}); envelope(await get(failure.app), 500, 'INTERNAL_ERROR'); assert.equal(failure.reads.length, 1); assert.equal(failure.identities.length, 1);
  const text = JSON.stringify(logs); for (const secret of [CONTENT, 'synthetic原话', TOKEN, DIGEST, PRIVATE]) assert(!text.includes(secret));
});

// Finite synthetic Pool; SQL text assertions inspect real adapters, not a SQL engine.
const SQL = 'SELECT e.id AS "expressionId", e.owner_id AS "ownerId", e.session_id AS "sessionId", e.content AS "content", e.created_at AS "createdAt" FROM "expressions" e JOIN "sessions" s ON s.id=e.session_id AND s.owner_id=e.owner_id WHERE e.id=$1 AND e.owner_id=$2 LIMIT 2';
const dbConfig = () => ({host: '127.0.0.1', port: 55432, database: 'echozone_phase5_qa', user: 'echozone_qa', password: 'synthetic-expression-password'});
function pgFixture({rows = () => [{...row(), createdAt: new Date(CREATED)}], after = undefined, fault = false, during = null} = {}) {
  const state = {queries: [], authReads: 0, ends: 0, connects: 0, listener: null};
  const pool = {
    async query(text, values) {
      state.queries.push({text, values: [...values]}); assert(state.queries.length <= 3, 'synthetic Pool permits at most one request');
      if (text.includes('FROM auth_sessions s')) {
        assert.deepEqual(values, [DIGEST]); state.authReads++; assert(state.authReads <= 2);
        const value = state.authReads === 2 && after !== undefined ? after() : session();
        return {rows: value === null ? [] : [{id: value.id, ownerId: value.ownerId, tokenDigest: value.tokenDigest, createdAt: new Date(value.createdAt), expiresAt: new Date(value.expiresAt), revokedAt: value.revokedAt === null ? null : new Date(value.revokedAt), ownerUserId: value.owner.id, ownerDisabledAt: value.owner.disabledAt === null ? null : new Date(value.owner.disabledAt)}]};
      }
      assert.equal(text, SQL); assert.deepEqual(values, [ID, USER]); if (fault) throw Error(PRIVATE + CONTENT); if (during) during(state); return {rows: rows(values)};
    },
    async connect() {state.connects++; throw Error('expression read never borrows a transaction');},
    async end() {state.ends++;}, on(event, listener) {assert.equal(event, 'error'); state.listener = listener; return pool;},
  }; return {pool, state};
}
async function composed(t, options) {const f = pgFixture(options), app = await createPostgresApplication(dbConfig(), {poolFactory: () => f.pool, clock: () => NOW}); t.after(() => app.close()); return {...f, app};}

test('pg composition is inert then performs auth/expression/auth SELECTs with no write or credentials', B, async t => {
  const f = await composed(t); assert.equal(f.state.queries.length, 0); assert.deepEqual(envelope(await get(f.app), 200), view()); assert.equal(f.state.queries.length, 3); assert.equal(f.state.authReads, 2); assert.equal(f.state.connects, 0); assert.equal(f.app.server.listening, false);
  const query = f.state.queries[1]; assert.equal(query.text, SQL); assert.deepEqual(query.values, [ID, USER]); assert.doesNotMatch(query.text, /auth_sessions|token|password|INSERT|UPDATE|DELETE|RETURNING|\*/i); assert.match(query.text, /JOIN "sessions" s ON s\.id=e\.session_id AND s\.owner_id=e\.owner_id/);
  for (const q of f.state.queries) {assert.match(q.text, /^SELECT/); assert(!q.values.includes(TOKEN));} await f.app.close(); assert.equal(f.state.ends, 1);
});
test('pg synthetic zero rows stands for an absent, foreign or unmatched-parent expression', B, async t => {
  const f = await composed(t, {rows: () => []}); envelope(await get(f.app), 404, 'RESOURCE_NOT_FOUND'); assert.equal(f.state.authReads, 2); assert.equal(f.state.queries.length, 3);
});
test('pg malformed, foreign and non-Date driver rows close before post-read auth', B, async t => {
  for (const extra of [{ownerId: 'other'}, {expressionId: 'other'}, {sessionId: 's\n'}, {createdAt: 'not-a-Date'}, {content: 'x'.repeat(20001)}]) {const f = await composed(t, {rows: () => [{...row(), createdAt: new Date(CREATED), ...extra}]}); envelope(await get(f.app), 500, 'INTERNAL_ERROR'); assert.equal(f.state.queries.length, 2);}
});
test('pg query faults keep fixed HTTP 500 without retry or transaction', B, async t => {const f = await composed(t, {fault: true}); envelope(await get(f.app), 500, 'INTERNAL_ERROR'); assert.equal(f.state.queries.length, 2); assert.equal(f.state.connects, 0);});
test('pg post-expression auth absence, changed session/owner, revocation and expiry yield 401', B, async t => {
  for (const after of [() => null, () => session({id: 'other'}), () => session({ownerId: 'other', owner: {id: 'other', disabledAt: null}}), () => session({revokedAt: NOW}), () => session({expiresAt: NOW})]) {const f = await composed(t, {after}); envelope(await get(f.app), 401, 'AUTH_REQUIRED'); assert.equal(f.state.queries.length, 3);}
});
test('pg idle fault before read blocks every query and discards private payload', B, async t => {const f = await composed(t); f.state.listener(Error(PRIVATE + CONTENT)); envelope(await get(f.app), 500, 'INTERNAL_ERROR'); assert.equal(f.state.queries.length, 0);});
test('pg idle fault during expression prevents post-read auth SQL', B, async t => {const f = await composed(t, {during: state => state.listener(Error(PRIVATE + CONTENT))}); envelope(await get(f.app), 500, 'INTERNAL_ERROR'); assert.equal(f.state.queries.length, 2);});
test('resources block expression reads while closing and closed with one inert close promise', B, async () => {
  const f = pgFixture(); let release; const pending = new Promise(resolve => {release = resolve;}); f.pool.end = async () => {f.state.ends++; await pending;};
  const resources = createDatabaseResources(dbConfig(), () => f.pool); assert.equal(f.state.queries.length, 0); const first = resources.close(), second = resources.close(); assert.equal(first, second);
  try {await assert.rejects(resources.expressionReader.findForOwner(ID, USER), code('INTERNAL_ERROR')); assert.equal(f.state.queries.length, 0);} finally {release(); await first;}
  await assert.rejects(resources.expressionReader.findForOwner(ID, USER), code('INTERNAL_ERROR')); assert.equal(f.state.ends, 1); assert.equal(f.state.queries.length, 0); assert.equal(f.state.connects, 0);
});
test('close failure retains identity and blocks subsequent expression reads without I/O', B, async () => {
  const primary = Error(PRIVATE + CONTENT), f = pgFixture(); f.pool.end = async () => {f.state.ends++; throw primary;};
  const resources = createDatabaseResources(dbConfig(), () => f.pool), first = resources.close(); await assert.rejects(first, error => error === primary); assert.equal(resources.close(), first);
  await assert.rejects(resources.expressionReader.findForOwner(ID, USER), code('INTERNAL_ERROR')); assert.equal(f.state.ends, 1); assert.equal(f.state.queries.length, 0); assert.equal(f.state.connects, 0);
});
