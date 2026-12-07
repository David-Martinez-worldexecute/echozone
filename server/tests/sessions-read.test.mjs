import test from 'node:test';
import assert from 'node:assert/strict';
import {createApplication} from '../src/app.ts';
import {createPostgresApplication} from '../src/bootstrap.ts';
import {createDatabaseResources} from '../src/database/client.ts';
import {digestSessionToken} from '../src/modules/auth/session-token.ts';
import {parseExpressionSessionId, projectExpressionSession, readExpressionSession} from '../src/modules/sessions/service.ts';

const B = {timeout: 5000}, NOW = 1800000000000, CREATED = NOW - 30000;
const USER = 'expression_owner_A', AUTH_ID = 'auth_session_A', ID = 'expression_session_A';
const TOKEN = Buffer.alloc(32, 31).toString('base64url'), DIGEST = digestSessionToken(TOKEN);
const auth = {authorization: 'Bearer ' + TOKEN}, actor = {kind: 'authenticated', userId: USER, sessionId: AUTH_ID};
const row = (extra = {}) => ({sessionId: ID, ownerId: USER, createdAt: CREATED, ...extra});
const view = () => ({sessionId: ID, createdAt: new Date(CREATED).toISOString()});
const session = (extra = {}) => ({id: AUTH_ID, ownerId: USER, tokenDigest: DIGEST, createdAt: NOW - 2000, expiresAt: NOW + 10000, revokedAt: null, owner: {id: USER, disabledAt: null}, ...extra});
const code = expected => error => {assert.equal(error.code, expected); return true;};
function setup(t, {read = async () => row(), sessions = async () => session(), clock = () => NOW} = {}) {
  const reads = [], identities = [];
  const app = createApplication({
    sessionReader: {async findByTokenDigest(digest) {identities.push(digest); return sessions(identities.length);}},
    expressionSessionReader: {async findForOwner(id, owner) {reads.push([id, owner]); return read(id, owner);}}, clock,
  });
  t.after(() => app.close()); return {app, reads, identities};
}
const get = (app, path = ID, headers = auth) => app.inject({method: 'GET', url: '/api/v1/sessions/' + path, headers});
function envelope(response, status, expected) {
  assert.equal(response.statusCode, status, response.body); const body = response.json();
  assert.deepEqual(Object.keys(body).sort(), ['data', 'error', 'requestId', 'success']);
  assert.match(body.requestId, /^req_[a-f0-9-]{36}$/); assert.equal(response.headers['x-request-id'], body.requestId);
  assert.equal(response.headers['cache-control'], 'no-store'); assert.equal(response.headers.pragma, 'no-cache');
  assert.equal(response.headers['x-content-type-options'], 'nosniff');
  for (const secret of [TOKEN, DIGEST, 'private-expression-reader', 'password_hash', 'token_digest', 'secret-expression-content']) assert(!response.body.includes(secret));
  if (expected) {assert.equal(body.success, false); assert.equal(body.data, null); assert.deepEqual(body.error, {code: expected, message: ({AUTH_REQUIRED: '请先登录。', RESOURCE_NOT_FOUND: '记录不存在。', INPUT_INVALID: '请求数据不完整。', INTERNAL_ERROR: '服务暂时未完成请求。'})[expected]});}
  else {assert.equal(body.success, true); assert.equal(body.error, null);} return body.data;
}

test('strict expression IDs preserve ASCII boundary values', B, () => {
  for (const id of ['a', '0', '_', '-', 'Mixed-A_09', 'A'.repeat(100)]) assert.equal(parseExpressionSessionId(id), id);
});
test('ID parser rejects actual forbidden characters and nonstrings without coercion', B, () => {
  let coerces = 0; const hostile = {toString() {coerces++; throw Error('private-expression-reader');}};
  for (const id of ['', 'a'.repeat(101), 'x\n', 'x\r', 'x\r\n', 'x\u0000', 'x y', 'x.y', 'x/y', '会话', null, undefined, 1, true, [], {}, new String(ID), hostile]) assert.throws(() => parseExpressionSessionId(id), code('INPUT_INVALID'));
  assert.equal(coerces, 0);
});
test('service rejects an invalid principal before expression I/O', B, async () => {
  let reads = 0; const reader = {async findForOwner() {reads++; return row();}};
  for (const principal of [null, {}, {...actor, kind: 'anonymous'}, {...actor, userId: ''}, {...actor, sessionId: 'auth\n'}]) await assert.rejects(readExpressionSession(principal, ID, reader, () => NOW, async () => actor), code('AUTH_REQUIRED'));
  assert.equal(reads, 0);
});
test('projection is a frozen detached two-field view', B, () => {
  const source = row(), result = projectExpressionSession(actor, ID, source, NOW);
  source.sessionId = 'changed'; source.ownerId = 'other'; source.createdAt = 0;
  assert.deepEqual(result, view()); assert(Object.isFrozen(result)); assert.deepEqual(Reflect.ownKeys(result), ['sessionId', 'createdAt']);
});
test('null projection uses fixed missing-resource status', B, () => assert.throws(() => projectExpressionSession(actor, ID, null, NOW), code('RESOURCE_NOT_FOUND')));
test('projection rejects foreign owner, wrong ID, extra fields and malformed rows', B, () => {
  const inherited = Object.create(row());
  for (const value of [undefined, [], {}, inherited, row({ownerId: 'other'}), row({sessionId: 'different'}), row({sessionId: ID + '\n'}), {...row(), content: 'secret-expression-content'}, {...row(), [Symbol('extra')]: 1}, row({createdAt: String(CREATED)})]) assert.throws(() => projectExpressionSession(actor, ID, value, NOW), code('INTERNAL_ERROR'));
});
test('projection required accessors and proxies run no traps', B, () => {
  let effects = 0; const source = row(); Object.defineProperty(source, 'createdAt', {get() {effects++; throw Error('private-expression-reader');}});
  const proxy = new Proxy(row(), {getPrototypeOf() {effects++; throw Error();}, ownKeys() {effects++; throw Error();}});
  const revoked = Proxy.revocable(row(), {}); revoked.revoke();
  for (const value of [source, proxy, revoked.proxy]) assert.throws(() => projectExpressionSession(actor, ID, value, NOW), code('INTERNAL_ERROR'));
  assert.equal(effects, 0);
});
test('projection validates Date-range clock and timestamp boundaries without future rows', B, () => {
  for (const now of [NaN, Infinity, -Infinity, 1.5, 8640000000000001, -8640000000000001, undefined, '1']) assert.throws(() => projectExpressionSession(actor, ID, row(), now), code('INTERNAL_ERROR'));
  for (const createdAt of [NaN, Infinity, 1.5, NOW + 1, 8640000000000001]) assert.throws(() => projectExpressionSession(actor, ID, row({createdAt}), NOW), code('INTERNAL_ERROR'));
  for (const at of [-8640000000000000, 0, 8640000000000000]) assert.equal(projectExpressionSession(actor, ID, row({createdAt: at}), at).createdAt, new Date(at).toISOString());
});
test('service reads by authenticated owner then revalidates then samples clock', B, async () => {
  const order = [], reader = {async findForOwner(id, owner) {assert.equal(this, reader); assert.deepEqual([id, owner], [ID, USER]); order.push('read'); return row();}};
  assert.deepEqual(await readExpressionSession(actor, ID, reader, () => {order.push('clock'); return NOW;}, async () => {order.push('revalidate'); return actor;}), view());
  assert.deepEqual(order, ['read', 'revalidate', 'clock']);
});
test('missing lookup is revalidated before fixed 404', B, async () => {
  let checked = 0; await assert.rejects(readExpressionSession(actor, ID, {async findForOwner() {return null;}}, () => NOW, async () => {checked++; return actor;}), code('RESOURCE_NOT_FOUND')); assert.equal(checked, 1);
});
test('auth lost after a missing lookup takes precedence over 404', B, async () => {
  await assert.rejects(readExpressionSession(actor, ID, {async findForOwner() {return null;}}, () => NOW, async () => null), code('AUTH_REQUIRED'));
});
test('changed authenticated user or session after I/O yields 401', B, async () => {
  for (const current of [{...actor, userId: 'other'}, {...actor, sessionId: 'other'}, {...actor, kind: 'anonymous'}]) await assert.rejects(readExpressionSession(actor, ID, {async findForOwner() {return row();}}, () => NOW, async () => current), code('AUTH_REQUIRED'));
});
test('service captures the own callback and receiver and ignores mutable call properties', B, async () => {
  let reads = 0, effects = 0; const reader = {async findForOwner() {reads++; assert.equal(this, reader); return row();}};
  const revalidate = async () => {Object.defineProperty(reader, 'findForOwner', {get() {effects++; throw Error();}}); return actor;};
  Object.defineProperty(reader.findForOwner, 'call', {get() {effects++; throw Error();}});
  Object.defineProperty(revalidate, 'call', {get() {effects++; throw Error();}});
  assert.deepEqual(await readExpressionSession(actor, ID, reader, () => NOW, revalidate), view()); assert.equal(reads, 1); assert.equal(effects, 0);
});
test('service rejects inherited/accessor/proxy capabilities without invoking them', B, async () => {
  let effects = 0; const callback = async () => row();
  const invalid = [null, {}, [], Object.create({findForOwner: callback}), {findForOwner: 1}, Object.defineProperty({}, 'findForOwner', {get() {effects++; return callback;}}), new Proxy({findForOwner: callback}, {getOwnPropertyDescriptor() {effects++; throw Error();}}), {findForOwner: new Proxy(callback, {apply() {effects++; throw Error();}})}];
  for (const reader of invalid) await assert.rejects(readExpressionSession(actor, ID, reader, () => NOW, async () => actor), code('INTERNAL_ERROR'));
  assert.equal(effects, 0);
});
test('reader failures retain identity without retry or revalidation', B, async () => {
  const primary = Error('private-expression-reader'); let reads = 0, checked = 0;
  await assert.rejects(readExpressionSession(actor, ID, {async findForOwner() {reads++; throw primary;}}, () => NOW, async () => {checked++; return actor;}), error => error === primary);
  assert.equal(reads, 1); assert.equal(checked, 0);
});
test('revalidation errors retain identity and prevent completion clock', B, async () => {
  const primary = Error('private-expression-reader'); let clocks = 0;
  await assert.rejects(readExpressionSession(actor, ID, {async findForOwner() {return row();}}, () => {clocks++; return NOW;}, async () => {throw primary;}), error => error === primary); assert.equal(clocks, 0);
});
test('clock and identity snapshots are taken at their intended sides of I/O', B, async () => {
  let release, entered; const ready = new Promise(resolve => {entered = resolve;}), pending = new Promise(resolve => {release = resolve;});
  const principal = {...actor}; let now = CREATED - 1;
  const operation = readExpressionSession(principal, ID, {async findForOwner(id, owner) {assert.deepEqual([id, owner], [ID, USER]); entered(); return pending;}}, () => now, async () => actor);
  await ready; principal.userId = 'other'; principal.sessionId = 'other'; now = NOW; release(row()); assert.deepEqual(await operation, view());
});
test('HTTP exposes only expression metadata and performs two auth reads', B, async t => {
  const f = setup(t); assert.deepEqual(envelope(await get(f.app), 200), view()); assert.deepEqual(f.reads, [[ID, USER]]); assert.deepEqual(f.identities, [DIGEST, DIGEST]); assert.equal(f.app.server.listening, false);
});
test('HTTP hides other-owner sessions identically to absent sessions', B, async t => {
  const records = [row({sessionId: 'foreign', ownerId: 'other'})]; const f = setup(t, {read: async (id, owner) => records.find(value => value.sessionId === id && value.ownerId === owner) ?? null});
  const first = await get(f.app, 'foreign'), second = await get(f.app, 'missing'); envelope(first, 404, 'RESOURCE_NOT_FOUND'); envelope(second, 404, 'RESOURCE_NOT_FOUND');
  assert.deepEqual(first.json().error, second.json().error); assert.deepEqual(f.reads, [['foreign', USER], ['missing', USER]]); assert.equal(f.identities.length, 4);
});
test('HTTP invalid Bearer values stop before any lookup', B, async t => {
  const f = setup(t); for (const header of [undefined, '', 'bearer ' + TOKEN, 'Bearer short', 'Bearer ' + TOKEN + ' ', 'Bearer ' + TOKEN + ', Bearer ' + TOKEN]) envelope(await get(f.app, ID, header === undefined ? {} : {authorization: header}), 401, 'AUTH_REQUIRED');
  assert.equal(f.reads.length, 0); assert.equal(f.identities.length, 0);
});
test('HTTP initial absent, expired, revoked or disabled auth stops expression reads', B, async t => {
  for (const value of [null, session({expiresAt: NOW}), session({revokedAt: NOW - 1}), session({owner: {id: USER, disabledAt: NOW - 1}})]) {
    const f = setup(t, {sessions: async () => value}); envelope(await get(f.app), 401, 'AUTH_REQUIRED'); assert.equal(f.reads.length, 0);
  }
});
test('HTTP revalidates missing, revoked, disabled and changed auth after expression I/O', B, async t => {
  for (const value of [null, session({id: 'other'}), session({ownerId: 'other', owner: {id: 'other', disabledAt: null}}), session({revokedAt: NOW}), session({owner: {id: USER, disabledAt: NOW}})]) {
    const f = setup(t, {sessions: async n => n === 1 ? session() : value}); envelope(await get(f.app), 401, 'AUTH_REQUIRED'); assert.equal(f.reads.length, 1); assert.equal(f.identities.length, 2);
  }
});
test('HTTP expiry is checked using post-I/O time even when row is absent', B, async t => {
  for (const stored of [row(), null]) {let now = NOW; const f = setup(t, {read: async () => {now += 10000; return stored;}, clock: () => now}); envelope(await get(f.app), 401, 'AUTH_REQUIRED'); assert.equal(f.identities.length, 2);}
});
test('HTTP query extras fail before authentication or expression I/O', B, async t => {
  const f = setup(t); for (const query of ['?ownerId=other', '?sessionId=other', '?x=1', '?x=1&x=2', '?content=secret']) envelope(await get(f.app, ID + query), 422, 'INPUT_INVALID'); assert.equal(f.identities.length, 0); assert.equal(f.reads.length, 0);
});
test('HTTP decoded forbidden path characters and excessive length fail before I/O', B, async t => {
  const f = setup(t); for (const id of ['x%0A', 'x%0D', 'x%00', 'x%20', 'x.y', '%E4%BC%9A', 'a'.repeat(101)]) envelope(await get(f.app, id), 422, 'INPUT_INVALID'); assert.equal(f.identities.length, 0); assert.equal(f.reads.length, 0);
});
test('HTTP keeps valid one-character and 100-character IDs as strings', B, async t => {
  const f = setup(t, {read: async id => row({sessionId: id})}); for (const id of ['0', '_', '-', 'A'.repeat(100)]) assert.equal(envelope(await get(f.app, id), 200).sessionId, id);
  assert.deepEqual(f.reads, ['0', '_', '-', 'A'.repeat(100)].map(id => [id, USER]));
});
test('HTTP nonempty GET payloads fail before authentication and metadata lookup', B, async t => {
  const f = setup(t); for (const payload of ['{}', {ownerId: 'other'}, 'secret-expression-content']) envelope(await f.app.inject({method: 'GET', url: '/api/v1/sessions/' + ID, headers: {...auth, 'content-type': 'application/json'}, payload}), 422, 'INPUT_INVALID'); assert.equal(f.identities.length, 0); assert.equal(f.reads.length, 0);
});
test('HTTP rejects transfer encoding and nonzero or malformed length framing', B, async t => {
  const f = setup(t); for (const extra of [{'transfer-encoding': 'chunked'}, {'transfer-encoding': 'identity'}, {'content-length': '1'}, {'content-length': '00'}, {'content-length': '-1'}]) envelope(await get(f.app, ID, {...auth, ...extra}), 422, 'INPUT_INVALID'); assert.equal(f.identities.length, 0); assert.equal(f.reads.length, 0);
});
test('HTTP literal zero-length framing is a positive empty-GET control', B, async t => {const f = setup(t); assert.deepEqual(envelope(await get(f.app, ID, {...auth, 'content-length': '0'}), 200), view());});
test('only bounded GET is registered, without collection or mutation routes', B, async t => {
  const f = setup(t); for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) envelope(await f.app.inject({method, url: '/api/v1/sessions/' + ID, headers: auth}), 404, 'RESOURCE_NOT_FOUND');
  const head = await f.app.inject({method: 'HEAD', url: '/api/v1/sessions/' + ID, headers: auth}); assert.equal(head.statusCode, 404); assert.equal(head.payload, ''); assert.equal(head.headers['cache-control'], 'no-store'); assert.match(head.headers['x-request-id'], /^req_[a-f0-9-]{36}$/);
  envelope(await f.app.inject({method: 'GET', url: '/api/v1/sessions', headers: auth}), 404, 'RESOURCE_NOT_FOUND');
  envelope(await f.app.inject({method: 'GET', url: '/api/v1/sessions/', headers: auth}), 422, 'INPUT_INVALID'); assert.equal(f.identities.length, 0); assert.equal(f.reads.length, 0);
});
test('default application omits optional expression-session route', B, async t => {
  const app = createApplication({sessionReader: {async findByTokenDigest() {throw Error('unexpected auth');}}}); t.after(() => app.close()); envelope(await get(app), 404, 'RESOURCE_NOT_FOUND');
});
test('application rejects malformed expression reader data without getters', B, () => {
  let reads = 0; for (const expressionSessionReader of [null, false, {}, {findForOwner: 1}, Object.defineProperty({}, 'findForOwner', {get() {reads++; return async () => null;}})]) assert.throws(() => createApplication({sessionReader: {async findByTokenDigest() {return null;}}, expressionSessionReader}), /Explicit expression session reader required\./); assert.equal(reads, 0);
});
test('HTTP malformed, foreign and future adapter rows remain fixed 500', B, async t => {
  for (const value of [undefined, row({ownerId: 'other'}), row({sessionId: 'other'}), row({createdAt: NOW + 1}), {...row(), content: 'secret-expression-content'}]) {const f = setup(t, {read: async () => value}); envelope(await get(f.app), 500, 'INTERNAL_ERROR'); assert.equal(f.identities.length, 2);}
});
test('HTTP metadata driver failure is fixed 500 with one attempt', B, async t => {
  const f = setup(t, {read: async () => {throw Error('private-expression-reader');}}); envelope(await get(f.app), 500, 'INTERNAL_ERROR'); assert.equal(f.reads.length, 1); assert.equal(f.identities.length, 1);
});
test('authentication session endpoint stays distinct from expression session metadata', B, async t => {
  const f = setup(t), response = await f.app.inject({method: 'GET', url: '/api/v1/auth/session', headers: auth}); assert.deepEqual(envelope(response, 200), {userId: USER, sessionId: AUTH_ID}); assert.equal(f.reads.length, 0); assert.notEqual(AUTH_ID, ID);
});

// Genuine app/adapters with an explicitly finite synthetic Pool. No SQL engine.
const dbConfig = () => ({host: '127.0.0.1', port: 55432, database: 'echozone_phase5_qa', user: 'echozone_qa', password: 'synthetic-expression-reader-password'});
function pgFixture({rows = () => [{sessionId: ID, ownerId: USER, createdAt: new Date(CREATED)}], after = null, fault = false, during = null} = {}) {
  const state = {queries: [], authReads: 0, ends: 0, connects: 0, listener: null};
  const pool = {
    async query(text, values) {
      state.queries.push({text, values: [...values]}); assert(state.queries.length <= 3, 'finite Pool allows at most one read request');
      if (text.includes('FROM auth_sessions s')) {
        assert.deepEqual(values, [DIGEST]); state.authReads++; assert(state.authReads <= 2);
        const value = state.authReads === 2 && after ? after() : session();
        return {rows: value === null ? [] : [{id: value.id, ownerId: value.ownerId, tokenDigest: value.tokenDigest, createdAt: new Date(value.createdAt), expiresAt: new Date(value.expiresAt), revokedAt: value.revokedAt === null ? null : new Date(value.revokedAt), ownerUserId: value.owner.id, ownerDisabledAt: value.owner.disabledAt === null ? null : new Date(value.owner.disabledAt)}]};
      }
      assert.equal(text, 'SELECT s.id AS "sessionId", s.owner_id AS "ownerId", s.created_at AS "createdAt" FROM "sessions" s WHERE s.id=$1 AND s.owner_id=$2 LIMIT 2');
      assert.deepEqual(values, [ID, USER]); if (fault) throw Error('private-expression-reader'); if (during) during(state); return {rows: rows(values)};
    },
    async connect() {state.connects++; throw Error('metadata never borrows a transaction');},
    async end() {state.ends++;}, on(event, listener) {assert.equal(event, 'error'); state.listener = listener; return pool;},
  }; return {pool, state};
}
async function composed(t, options) {const f = pgFixture(options), app = await createPostgresApplication(dbConfig(), {poolFactory: () => f.pool, clock: () => NOW}); t.after(() => app.close()); return {...f, app};}

test('Postgres composition stays inert then performs auth/expression/auth SELECTs', B, async t => {
  const f = await composed(t); assert.equal(f.state.queries.length, 0); assert.deepEqual(envelope(await get(f.app), 200), view());
  assert.equal(f.state.queries.length, 3); assert.equal(f.state.authReads, 2); assert.equal(f.state.connects, 0); assert.equal(f.app.server.listening, false);
  for (const q of f.state.queries) {assert.match(q.text, /^SELECT/); assert.doesNotMatch(q.text, /INSERT|UPDATE|DELETE|password_hash|expressions/i); assert(!q.values.includes(TOKEN));} await f.app.close(); assert.equal(f.state.ends, 1);
});
test('Postgres owner-scoped zero rows hides missing and other-owner metadata', B, async t => {
  const foreign = {sessionId: ID, ownerId: 'other', createdAt: new Date(CREATED)};
  const f = await composed(t, {rows: ([id, owner]) => [foreign].filter(row => row.sessionId === id && row.ownerId === owner)});
  envelope(await get(f.app), 404, 'RESOURCE_NOT_FOUND'); assert.equal(f.state.authReads, 2); assert.equal(f.state.queries.length, 3);
});
test('Postgres malformed and cross-owner driver replies fail closed', B, async t => {
  for (const value of [{sessionId: ID, ownerId: 'other', createdAt: new Date(CREATED)}, {sessionId: 'other', ownerId: USER, createdAt: new Date(CREATED)}, {sessionId: ID, ownerId: USER, createdAt: 'not-a-Date'}]) {const f = await composed(t, {rows: () => [value]}); envelope(await get(f.app), 500, 'INTERNAL_ERROR'); assert.equal(f.state.queries.length, 2);}
});
test('Postgres query faults use fixed 500 and do not retry', B, async t => {const f = await composed(t, {fault: true}); envelope(await get(f.app), 500, 'INTERNAL_ERROR'); assert.equal(f.state.queries.length, 2); assert.equal(f.state.connects, 0);});
test('Postgres auth changes and expiry are checked after metadata query', B, async t => {
  for (const after of [() => null, () => session({id: 'other'}), () => session({ownerId: 'other', owner: {id: 'other', disabledAt: null}}), () => session({expiresAt: NOW})]) {const f = await composed(t, {after}); envelope(await get(f.app), 401, 'AUTH_REQUIRED'); assert.equal(f.state.queries.length, 3);}
});
test('Postgres idle-error gate blocks metadata route before any SQL', B, async t => {const f = await composed(t); f.state.listener(Error('private-expression-reader')); envelope(await get(f.app), 500, 'INTERNAL_ERROR'); assert.equal(f.state.queries.length, 0);});
test('controlled resources stop expression reads while closing and close once', B, async () => {
  const f = pgFixture(); let release; const end = new Promise(resolve => {release = resolve;}); f.pool.end = async () => {f.state.ends++; await end;};
  const resources = createDatabaseResources(dbConfig(), () => f.pool); const first = resources.close(), second = resources.close(); assert.equal(first, second);
  try {await assert.rejects(resources.expressionSessionReader.findForOwner(ID, USER), code('INTERNAL_ERROR')); assert.equal(f.state.queries.length, 0);} finally {release(); await first;}
  await assert.rejects(resources.expressionSessionReader.findForOwner(ID, USER), code('INTERNAL_ERROR')); assert.equal(f.state.ends, 1); assert.equal(f.state.queries.length, 0);
});
test('idle error during expression I/O stops post-read auth without extra SQL', B, async t => {const f = await composed(t, {during: state => state.listener(Error('private-expression-reader'))}); envelope(await get(f.app), 500, 'INTERNAL_ERROR'); assert.equal(f.state.queries.length, 2);});
