import test from 'node:test';
import assert from 'node:assert/strict';
import {DomainError} from '../src/core/errors.ts';
import {digestSessionToken} from '../src/modules/auth/session-token.ts';
import {createPgExpressionSessionCreationTransactions} from '../src/modules/sessions/create-repository.ts';
import {createExpressionSession} from '../src/modules/sessions/create-service.ts';

// Finite synthetic pg capabilities only: no pg import, network, DB or server.
const NOW = 1796540000000;
const TOKEN = Buffer.alloc(32, 7).toString('base64url');
const DIGEST = digestSessionToken(TOKEN);
const ACTOR = Object.freeze({kind: 'authenticated', userId: 'owner_a', sessionId: 'session_a'});
const ID = 'exp_session_repository_a';
const BEGIN = 'BEGIN ISOLATION LEVEL READ COMMITTED';
const OWNER_LOCK = 'SELECT id FROM users WHERE id=$1 FOR UPDATE';
const AUTH_LOCK = 'SELECT id FROM auth_sessions WHERE id=$1 AND owner_id=$2 AND token_digest=$3 FOR UPDATE';
const INSERT = 'INSERT INTO sessions (id,owner_id,created_at) VALUES ($1,$2,$3::timestamptz) RETURNING id AS "sessionId",owner_id AS "ownerId",created_at AS "createdAt"';
const AUTH_SQL = `SELECT
  s.id AS "id",
  s.owner_id AS "ownerId",
  s.token_digest AS "tokenDigest",
  s.created_at AS "createdAt",
  s.expires_at AS "expiresAt",
  s.revoked_at AS "revokedAt",
  u.id AS "ownerUserId",
  u.disabled_at AS "ownerDisabledAt"
FROM auth_sessions s
JOIN users u ON u.id = s.owner_id
WHERE s.token_digest = $1
LIMIT 2`;
const CONSENT_SQL = `SELECT DISTINCT ON (c."scope")
  c."id" AS "id",
  c."owner_id" AS "ownerId",
  c."sequence" AS "sequence",
  c."scope" AS "scope",
  c."granted" AS "granted",
  c."created_at" AS "createdAt",
  c."revoked_at" AS "revokedAt",
  c."expires_at" AS "expiresAt"
FROM "consent_records" c
WHERE c."owner_id"=$1
ORDER BY c."scope",c."sequence" DESC
LIMIT 3`;
const codeIs = code => error => error instanceof DomainError && error.code === code
  && error.status === ({INTERNAL_ERROR: 500, AUTH_REQUIRED: 401, CONSENT_REQUIRED: 403, REVISION_CONFLICT: 409}[code]);
const same = expected => actual => actual === expected;
const record = (patch = {}) => ({sessionId: ID, ownerId: ACTOR.userId, createdAt: NOW, ...patch});
const authRow = (actor = ACTOR, digest = DIGEST, patch = {}) => ({
  id: actor.sessionId, ownerId: actor.userId, tokenDigest: digest,
  createdAt: new Date(NOW - 10000), expiresAt: new Date(NOW + 60000),
  revokedAt: null, ownerUserId: actor.userId, ownerDisabledAt: null, ...patch,
});
const consentRow = (actor = ACTOR, patch = {}) => ({
  id: 'consent_cloud_a', ownerId: actor.userId, sequence: '7', scope: 'cloud-save', granted: true,
  createdAt: new Date(NOW - 1000), revokedAt: null, expiresAt: new Date(NOW + 60000), ...patch,
});
const insertedRow = (patch = {}) => ({sessionId: ID, ownerId: ACTOR.userId, createdAt: new Date(NOW), ...patch});
function deferred() {
  let resolve, reject;
  const promise = new Promise((yes, no) => {resolve = yes; reject = no;});
  return {promise, resolve, reject};
}
function hostile(target = {}) {
  const count = {traps: 0, thenReads: 0};
  const fail = () => {count.traps++; throw new Error('fixture Proxy trap');};
  const value = new Proxy(target, {
    get(_target, key) {
      // Promise assimilation inspects then before product admission; only this
      // protocol read is harmless, separately counted, and returns undefined.
      if (key === 'then') {count.thenReads++; return undefined;}
      return fail();
    },
    getPrototypeOf: fail, getOwnPropertyDescriptor: fail, ownKeys: fail,
    has: fail, set: fail, apply: fail,
  });
  return {value, count};
}
function getterObject(base, key) {
  const count = {gets: 0};
  Object.defineProperty(base, key, {enumerable: true, configurable: true,
    get() {count.gets++; throw new Error('fixture getter');}});
  return {value: base, count};
}
function kindOf(text) {
  if (text === BEGIN) return 'begin';
  if (text === OWNER_LOCK) return 'owner';
  if (text === AUTH_LOCK) return 'authLock';
  if (text === INSERT) return 'insert';
  if (text === AUTH_SQL) return 'auth';
  if (text === CONSENT_SQL) return 'consent';
  if (text === 'COMMIT') return 'commit';
  if (text === 'ROLLBACK') return 'rollback';
  assert.fail(`Unexpected SQL: ${text}`);
}
function harness(options = {}) {
  const calls = [], releases = [];
  let connects = 0, authReads = 0, consentReads = 0;
  const actor = options.actor ?? ACTOR, digest = options.digest ?? DIGEST;
  const responses = options.responses ?? {};
  class Client {
    query(text, values) {
      assert.equal(this, client, 'captured query receiver');
      assert.equal(typeof text, 'string');
      assert.ok(Array.isArray(values) && values.every(value => typeof value === 'string'));
      const kind = kindOf(text);
      if (kind === 'auth') authReads++;
      if (kind === 'consent') consentReads++;
      const call = {kind, text, values: [...values], receiver: this}; calls.push(call);
      let response;
      if (Object.hasOwn(responses, kind)) {
        const configured = responses[kind];
        response = typeof configured === 'function'
          ? configured({kind, text, values, call, calls, client, authReads, consentReads}) : configured;
      } else if (kind === 'owner' || kind === 'authLock') response = {rows: [{id: values[0]}]};
      else if (kind === 'auth') response = {rows: [authRow(actor, digest)]};
      else if (kind === 'consent') response = {rows: [consentRow(actor)]};
      else if (kind === 'insert') response = {rows: [{sessionId: values[0], ownerId: values[1], createdAt: new Date(values[2])}]};
      else response = {rows: []};
      return Promise.resolve(response);
    }
    release(error) {
      assert.equal(this, client, 'captured release receiver');
      releases.push(arguments.length === 0 ? [] : [error]);
      if (options.releaseError) throw options.releaseError;
    }
  }
  const client = new Client();
  class Pool {
    connect() {
      assert.equal(this, pool, 'captured connect receiver'); connects++;
      if (options.connectError) return Promise.reject(options.connectError);
      return Promise.resolve(client);
    }
  }
  const pool = new Pool();
  return {pool, client, calls, releases, responses,
    repo: createPgExpressionSessionCreationTransactions(pool),
    get connects() {return connects;}, get authReads() {return authReads;}, get consentReads() {return consentReads;}};
}
const kinds = h => h.calls.map(call => call.kind);
const count = (h, kind) => h.calls.filter(call => call.kind === kind).length;
const insertion = (h, value = record()) => h.repo.withTransaction(async tx => {
  await tx.lockIdentity(ACTOR, DIGEST); return tx.insert(value);
});
const core = h => createExpressionSession(ACTOR, TOKEN, {cloudSave: true, expectedConsentSequence: 7}, h.repo, () => NOW, () => ID);
function rolledBack(h, discard = false) {
  assert.equal(count(h, 'commit'), 0); assert.equal(count(h, 'rollback'), 1); assert.equal(h.releases.length, 1);
  if (discard) assert.ok(h.releases[0][0] instanceof Error); else assert.deepEqual(h.releases, [[]]);
}
async function readOperation(h, kind) {
  return h.repo.withTransaction(async tx => {
    await tx.lockIdentity(ACTOR, DIGEST);
    return kind === 'auth' ? tx.sessionReader.findByTokenDigest(DIGEST) : tx.consentReader.findLatestForOwner(ACTOR.userId);
  });
}

test('[01] constructor is inert even for hostile pool and returns a frozen capability', async () => {
  const bad = hostile(), repo = createPgExpressionSessionCreationTransactions(bad.value);
  assert.ok(Object.isFrozen(repo)); assert.equal(bad.count.traps, 0);
  await assert.rejects(repo.withTransaction(async () => null), codeIs('INTERNAL_ERROR')); assert.equal(bad.count.traps, 0);
});

test('[02] invalid work is rejected before connect, including a Proxy function', async () => {
  const h = harness(), proxy = hostile(async () => null);
  for (const work of [null, undefined, 1, {}, proxy.value]) await assert.rejects(h.repo.withTransaction(work), codeIs('INTERNAL_ERROR'));
  assert.equal(h.connects, 0); assert.equal(proxy.count.traps, 0); assert.equal(h.calls.length, 0);
});

test('[03] inherited pg data methods and QueryResult class use the original receiver', async () => {
  class QueryResult {constructor(rows) {this.rows = rows;}}
  const h = harness({responses: {owner: ({values}) => new QueryResult([{id: values[0]}]),
    authLock: ({values}) => new QueryResult([{id: values[0]}]), insert: new QueryResult([insertedRow()])}});
  assert.equal(Object.hasOwn(h.pool, 'connect'), false); assert.equal(Object.hasOwn(h.client, 'query'), false);
  assert.deepEqual(await insertion(h), record());
  assert.equal(h.connects, 1); assert.equal(h.releases.length, 1); assert.ok(h.calls.every(call => call.receiver === h.client));
});

test('[04] query and release captures survive method and function.call replacement', async () => {
  const h = harness(), query = h.client.query, release = h.client.release;
  const fail = () => {assert.fail('replacement capability executed');};
  await h.repo.withTransaction(async tx => {
    h.client.query = fail; h.client.release = fail; query.call = fail; release.call = fail;
    await tx.lockIdentity(ACTOR, DIGEST); await tx.insert(record());
  });
  assert.equal(count(h, 'commit'), 1); assert.deepEqual(h.releases, [[]]);
});

test('[05] connect capture uses Reflect.apply and retains pool receiver during a gate', async () => {
  const h = harness(), gate = deferred(), entered = deferred();
  const connect = function () {assert.equal(this, h.pool); entered.resolve(); return gate.promise;};
  connect.call = () => assert.fail('connect.call read'); h.pool.connect = connect;
  const completion = h.repo.withTransaction(async tx => {await tx.lockIdentity(ACTOR, DIGEST); return 'done';});
  await entered.promise; h.pool.connect = () => assert.fail('replaced connect used'); gate.resolve(h.client);
  assert.equal(await completion, 'done'); assert.equal(count(h, 'commit'), 1); assert.equal(h.releases.length, 1);
});

test('[06] accessor and Proxy pg capabilities are rejected with zero executed traps', async () => {
  const h = harness(), getter = getterObject(h.pool, 'connect');
  await assert.rejects(h.repo.withTransaction(async () => null), codeIs('INTERNAL_ERROR'));
  assert.equal(getter.count.gets, 0); assert.equal(h.releases.length, 0);
  const h2 = harness(), query = getterObject(h2.client, 'query');
  await assert.rejects(h2.repo.withTransaction(async () => null), codeIs('INTERNAL_ERROR'));
  assert.equal(query.count.gets, 0); assert.equal(h2.releases.length, 1); assert.ok(h2.releases[0][0] instanceof Error);
  for (const key of ['query', 'release']) {
    const h3 = harness(), proxy = hostile(h3.client[key]); h3.client[key] = proxy.value;
    await assert.rejects(h3.repo.withTransaction(async () => null), codeIs('INTERNAL_ERROR'));
    assert.equal(proxy.count.traps, 0); assert.equal(h3.calls.length, 0); assert.equal(h3.releases.length, key === 'query' ? 1 : 0);
  }
  const proxyClient = hostile(harness().client), repo = createPgExpressionSessionCreationTransactions({connect: () => Promise.resolve(proxyClient.value)});
  await assert.rejects(repo.withTransaction(async () => null), codeIs('INTERNAL_ERROR')); assert.equal(proxyClient.count.traps, 0);
});

test('[07] owner and auth-session locks use exact order and string parameters', async () => {
  const h = harness(); await insertion(h);
  assert.deepEqual(kinds(h), ['begin', 'owner', 'authLock', 'insert', 'commit']);
  assert.deepEqual(h.calls.slice(0, 3).map(({text, values}) => ({text, values})), [
    {text: BEGIN, values: []}, {text: OWNER_LOCK, values: [ACTOR.userId]},
    {text: AUTH_LOCK, values: [ACTOR.sessionId, ACTOR.userId, DIGEST]},
  ]);
  assert.equal(h.connects, 1); assert.deepEqual(h.releases, [[]]);
});

test('[08] identical completed identity lock is idempotent', async () => {
  const h = harness(); await h.repo.withTransaction(async tx => {
    await tx.lockIdentity(ACTOR, DIGEST); await tx.lockIdentity({...ACTOR}, DIGEST); return tx.insert(record());
  });
  assert.equal(count(h, 'owner'), 1); assert.equal(count(h, 'authLock'), 1); assert.equal(count(h, 'commit'), 1);
});

test('[09] user, auth-session and digest rebinding poison even when swallowed', async () => {
  for (const [actor, digest] of [[{...ACTOR, userId: 'other'}, DIGEST], [{...ACTOR, sessionId: 'other'}, DIGEST], [ACTOR, 'b'.repeat(64)]]) {
    const h = harness(); await assert.rejects(h.repo.withTransaction(async tx => {
      await tx.lockIdentity(ACTOR, DIGEST); await assert.rejects(tx.lockIdentity(actor, digest), codeIs('INTERNAL_ERROR'));
    }), codeIs('INTERNAL_ERROR')); rolledBack(h); assert.equal(count(h, 'authLock'), 1);
  }
});

test('[10] malformed identity and digest avoid lock SQL and accessor execution', async () => {
  const proxy = hostile({...ACTOR}), getter = getterObject({...ACTOR}, 'userId');
  for (const actor of [null, {...ACTOR, userId: 'owner_a\n'}, {...ACTOR, kind: 'anonymous'}, proxy.value, getter.value]) {
    const h = harness(); await assert.rejects(h.repo.withTransaction(tx => tx.lockIdentity(actor, DIGEST)), codeIs('AUTH_REQUIRED'));
    assert.equal(count(h, 'owner'), 0); rolledBack(h);
  }
  for (const digest of ['a'.repeat(63), 'A'.repeat(64), `${DIGEST}\n`, 1, null]) {
    const h = harness(); await assert.rejects(h.repo.withTransaction(tx => tx.lockIdentity(ACTOR, digest)), codeIs('INTERNAL_ERROR'));
    assert.equal(count(h, 'owner'), 0); rolledBack(h);
  }
  assert.equal(proxy.count.traps, 0); assert.equal(getter.count.gets, 0);
});

test('[11] readers and insertion are closed until both locks finish', async () => {
  for (const operation of [tx => tx.sessionReader.findByTokenDigest(DIGEST), tx => tx.consentReader.findLatestForOwner(ACTOR.userId), tx => tx.insert(record())]) {
    const h = harness(); await assert.rejects(h.repo.withTransaction(operation), codeIs('INTERNAL_ERROR'));
    assert.deepEqual(kinds(h), ['begin', 'rollback']); rolledBack(h);
  }
});

test('[12] failed access during owner-lock await poisons before the auth lock', async () => {
  const gate = deferred(), entered = deferred(), h = harness({responses: {owner: () => {entered.resolve(); return gate.promise;}}});
  await assert.rejects(h.repo.withTransaction(async tx => {
    const locking = tx.lockIdentity(ACTOR, DIGEST); await entered.promise;
    await assert.rejects(tx.insert(record()), codeIs('INTERNAL_ERROR')); gate.resolve({rows: [{id: ACTOR.userId}]});
    await assert.rejects(locking, codeIs('INTERNAL_ERROR'));
  }), codeIs('INTERNAL_ERROR'));
  assert.equal(count(h, 'authLock'), 0); assert.equal(count(h, 'insert'), 0); rolledBack(h);
});

test('[13] zero-row owner or auth-session lock is AUTH_REQUIRED and stops later work', async () => {
  for (const kind of ['owner', 'authLock']) {
    const h = harness({responses: {[kind]: {rows: []}}});
    await assert.rejects(insertion(h), codeIs('AUTH_REQUIRED')); rolledBack(h);
    assert.equal(count(h, 'insert'), 0); assert.equal(count(h, 'authLock'), kind === 'owner' ? 0 : 1);
  }
});

test('[14] malformed, NULL, multi-row and cross-identity locks are fixed INTERNAL_ERROR', async () => {
  const badRows = [null, {rows: null}, {rows: [null]}, {rows: [{id: 'other'}]}, {rows: [{id: ACTOR.userId}, {id: ACTOR.userId}]}];
  for (const kind of ['owner', 'authLock']) for (const value of badRows) {
    const h = harness({responses: {[kind]: value}}); await assert.rejects(insertion(h), codeIs('INTERNAL_ERROR'));
    assert.equal(count(h, 'insert'), 0); rolledBack(h);
  }
});

test('[15] foreign digest, consent owner and insertion owner are rejected before SQL', async () => {
  for (const operation of [tx => tx.sessionReader.findByTokenDigest('b'.repeat(64)), tx => tx.consentReader.findLatestForOwner('other'), tx => tx.insert(record({ownerId: 'other'}))]) {
    const h = harness(); await assert.rejects(h.repo.withTransaction(async tx => {await tx.lockIdentity(ACTOR, DIGEST); return operation(tx);}), codeIs('INTERNAL_ERROR'));
    assert.deepEqual(kinds(h), ['begin', 'owner', 'authLock', 'rollback']); rolledBack(h);
  }
});

test('[16] reused auth reader may not rebind the locked session or owner', async () => {
  for (const patch of [{id: 'other'}, {ownerId: 'other', ownerUserId: 'other'}, {tokenDigest: 'b'.repeat(64)}]) {
    const h = harness({responses: {auth: {rows: [authRow(ACTOR, DIGEST, patch)]}}});
    await assert.rejects(readOperation(h, 'auth'), codeIs('INTERNAL_ERROR')); rolledBack(h);
  }
});

test('[17] real auth and consent readers preserve safe public shapes and exact SELECTs', async () => {
  const h = harness(); const value = await h.repo.withTransaction(async tx => {
    await tx.lockIdentity(ACTOR, DIGEST);
    return {auth: await tx.sessionReader.findByTokenDigest(DIGEST), consent: await tx.consentReader.findLatestForOwner(ACTOR.userId)};
  });
  assert.equal(value.auth.id, ACTOR.sessionId); assert.equal(value.auth.createdAt, NOW - 10000);
  assert.equal(value.auth.owner.id, ACTOR.userId); assert.equal(value.consent[0].sequence, 7);
  assert.ok(Object.isFrozen(value.auth)); assert.ok(Object.isFrozen(value.consent));
  assert.equal(h.calls.find(call => call.kind === 'auth').text, AUTH_SQL);
  assert.equal(h.calls.find(call => call.kind === 'consent').text, CONSENT_SQL);
});

test('[18] one exact metadata-only INSERT binds three string parameters', async () => {
  const h = harness(); await insertion(h);
  const call = h.calls.find(item => item.kind === 'insert'); assert.equal(call.text, INSERT);
  assert.deepEqual(call.values, [ID, ACTOR.userId, new Date(NOW).toISOString()]);
  assert.ok(!call.text.includes('consent_records')); assert.equal(call.values.length, 3);
  assert.ok(h.calls.every(item => item.values.every(value => !value.includes(TOKEN))));
});

test('[19] returned record is detached, closed, frozen and uses exact integer milliseconds', async () => {
  const returned = insertedRow(), h = harness({responses: {insert: {rows: [returned]}}});
  const input = Object.assign(Object.create(null), record()), value = await insertion(h, input);
  returned.sessionId = 'changed'; returned.createdAt.setTime(NOW + 50); input.sessionId = 'changed';
  assert.deepEqual(value, record()); assert.deepEqual(Reflect.ownKeys(value).sort(), ['createdAt', 'ownerId', 'sessionId']);
  assert.ok(Object.isFrozen(value)); assert.equal(typeof value.createdAt, 'number');
});

test('[20] one-character and 100-character ASCII identifier boundaries are retained', async () => {
  for (const sessionId of ['a', '_', '-', 'A9_-'.repeat(25)]) {
    const h = harness(); assert.equal((await insertion(h, record({sessionId}))).sessionId, sessionId);
    assert.equal(count(h, 'commit'), 1);
  }
});

test('[21] identifiers reject empty, overlong, Unicode, whitespace and trailing line breaks', async () => {
  for (const sessionId of ['', 'a'.repeat(101), '会话', 'a b', 'a\n', 'a\r\n', 'a\t', '/', 1, null]) {
    const h = harness(); await assert.rejects(insertion(h, record({sessionId})), codeIs('INTERNAL_ERROR'));
    assert.equal(count(h, 'insert'), 0); rolledBack(h);
  }
});

test('[22] metadata requires own-data and closed fields; inherited and extra fields fail', async () => {
  const missing = record(); delete missing.createdAt;
  const inherited = Object.assign(Object.create({createdAt: NOW}), {sessionId: ID, ownerId: ACTOR.userId});
  const symbol = record(); symbol[Symbol('extra')] = 'no';
  for (const value of [null, [], missing, inherited, {...record(), content: 'must_not_write'}, symbol]) {
    const h = harness(); await assert.rejects(insertion(h, value), codeIs('INTERNAL_ERROR'));
    assert.equal(count(h, 'insert'), 0); rolledBack(h);
  }
});

test('[23] full valid Date integer range including both endpoints round-trips', async () => {
  for (const createdAt of [-8640000000000000, -1, 0, 1, 8640000000000000]) {
    const h = harness(); assert.equal((await insertion(h, record({createdAt}))).createdAt, createdAt);
    assert.equal(h.calls.find(call => call.kind === 'insert').values[2], new Date(createdAt).toISOString());
  }
});

test('[24] invalid metadata times fail without coercion or insertion', async () => {
  for (const createdAt of [NaN, Infinity, -Infinity, 0.5, 8640000000000001, -8640000000000001, '0', 0n, null, new Date(NOW)]) {
    const h = harness(); await assert.rejects(insertion(h, record({createdAt})), codeIs('INTERNAL_ERROR'));
    assert.equal(count(h, 'insert'), 0); rolledBack(h);
  }
});

test('[25] input Proxy and getters fail without trap or getter execution', async () => {
  const proxy = hostile(record()), getter = getterObject(record(), 'createdAt');
  for (const value of [proxy.value, getter.value]) {
    const h = harness(); await assert.rejects(insertion(h, value), codeIs('INTERNAL_ERROR')); rolledBack(h);
  }
  assert.equal(proxy.count.traps, 0); assert.equal(getter.count.gets, 0);
});

test('[26] RETURNING requires exactly one non-NULL row', async () => {
  for (const value of [null, {rows: []}, {rows: null}, {rows: [null]}, {rows: [insertedRow(), insertedRow()]}]) {
    const h = harness({responses: {insert: value}}); await assert.rejects(insertion(h), codeIs('INTERNAL_ERROR')); rolledBack(h);
  }
});

test('[27] RETURNING rejects wrong ID, owner, instant, extra fields and lossy time forms', async () => {
  for (const patch of [{sessionId: 'other'}, {sessionId: `${ID}\n`}, {ownerId: 'other'}, {createdAt: new Date(NOW + 1)},
    {createdAt: new Date(NaN)}, {createdAt: NOW}, {createdAt: new Date(NOW).toISOString()}, {content: 'not_metadata'}]) {
    const h = harness({responses: {insert: {rows: [insertedRow(patch)]}}});
    await assert.rejects(insertion(h), codeIs('INTERNAL_ERROR')); rolledBack(h);
  }
});

test('[28] inherited QueryResult rows and inherited row fields are rejected', async () => {
  const inheritedRows = Object.create({rows: [insertedRow()]});
  const inheritedField = Object.assign(Object.create({createdAt: new Date(NOW)}), {sessionId: ID, ownerId: ACTOR.userId});
  for (const value of [inheritedRows, {rows: [inheritedField]}]) {
    const h = harness({responses: {insert: value}}); await assert.rejects(insertion(h), codeIs('INTERNAL_ERROR')); rolledBack(h);
  }
});

test('[29] QueryResult Proxy and rows accessor never reach old readers', async () => {
  for (const kind of ['owner', 'authLock', 'auth', 'consent', 'insert']) {
    const proxy = hostile({rows: []}), getter = getterObject({}, 'rows');
    for (const value of [proxy.value, getter.value]) {
      const h = harness({responses: {[kind]: value}});
      const run = kind === 'auth' || kind === 'consent' ? readOperation(h, kind) : insertion(h);
      await assert.rejects(run, codeIs('INTERNAL_ERROR')); rolledBack(h);
    }
    assert.equal(proxy.count.traps, 0); assert.equal(getter.count.gets, 0);
  }
});

test('[30] rows Proxy, index accessor, sparse array and Proxy row have zero traps', async () => {
  for (const kind of ['owner', 'authLock', 'auth', 'consent', 'insert']) {
    const proxyRows = hostile([]), proxyRow = hostile({}), getter = getterObject([{}], '0');
    for (const rows of [proxyRows.value, [proxyRow.value], getter.value, new Array(1)]) {
      const h = harness({responses: {[kind]: {rows}}});
      const run = kind === 'auth' || kind === 'consent' ? readOperation(h, kind) : insertion(h);
      await assert.rejects(run, codeIs('INTERNAL_ERROR')); rolledBack(h);
    }
    assert.equal(proxyRows.count.traps, 0); assert.equal(proxyRow.count.traps, 0); assert.equal(getter.count.gets, 0);
  }
});

test('[31] auth accessor, Proxy Date and malformed/null/multi rows fail before reuse', async () => {
  const proxyDate = hostile(new Date(NOW)), proxyOwner = hostile(), getter = getterObject(authRow(), 'createdAt');
  for (const rows of [[getter.value], [authRow(ACTOR, DIGEST, {createdAt: proxyDate.value})],
    [authRow(ACTOR, DIGEST, {ownerId: proxyOwner.value})], [null], [authRow(), authRow()]]) {
    const h = harness({responses: {auth: {rows}}}); await assert.rejects(readOperation(h, 'auth'), codeIs('INTERNAL_ERROR')); rolledBack(h);
  }
  assert.equal(proxyDate.count.traps, 0); assert.equal(proxyOwner.count.traps, 0); assert.equal(getter.count.gets, 0);
});

test('[32] consent accessor, Proxy values and malformed/null/multi rows fail before reuse', async () => {
  const proxyDate = hostile(new Date(NOW)), proxySequence = hostile(), getter = getterObject(consentRow(), 'granted');
  for (const rows of [[getter.value], [consentRow(ACTOR, {expiresAt: proxyDate.value})], [consentRow(ACTOR, {sequence: proxySequence.value})],
    [null], [consentRow(), consentRow()], [consentRow(), consentRow(), consentRow()]]) {
    const h = harness({responses: {consent: {rows}}}); await assert.rejects(readOperation(h, 'consent'), codeIs('INTERNAL_ERROR')); rolledBack(h);
  }
  assert.equal(proxyDate.count.traps, 0); assert.equal(proxySequence.count.traps, 0); assert.equal(getter.count.gets, 0);
});

test('[33] RETURNING accessors and Proxy Date/ID never execute user behavior', async () => {
  const proxyDate = hostile(new Date(NOW)), proxyId = hostile(), getter = getterObject(insertedRow(), 'ownerId');
  for (const row of [getter.value, insertedRow({createdAt: proxyDate.value}), insertedRow({sessionId: proxyId.value})]) {
    const h = harness({responses: {insert: {rows: [row]}}}); await assert.rejects(insertion(h), codeIs('INTERNAL_ERROR')); rolledBack(h);
  }
  assert.equal(proxyDate.count.traps, 0); assert.equal(proxyId.count.traps, 0); assert.equal(getter.count.gets, 0);
});

test('[34] Date built-ins ignore custom getTime and reject forged Dates', async () => {
  let custom = 0;
  class CustomDate extends Date {getTime() {custom++; throw new Error('custom getTime');}}
  const value = new CustomDate(NOW);
  Object.defineProperty(value, 'getTime', {get() {custom++; throw new Error('getTime getter');}});
  const h = harness({responses: {insert: {rows: [insertedRow({createdAt: value})]},
    auth: {rows: [authRow(ACTOR, DIGEST, {createdAt: new CustomDate(NOW - 10000)})]},
    consent: {rows: [consentRow(ACTOR, {createdAt: new CustomDate(NOW - 1000)})]}}});
  await h.repo.withTransaction(async tx => {await tx.lockIdentity(ACTOR, DIGEST);
    await tx.sessionReader.findByTokenDigest(DIGEST); await tx.consentReader.findLatestForOwner(ACTOR.userId); await tx.insert(record());});
  assert.equal(custom, 0);
  for (const createdAt of [{getTime() {custom++; return NOW;}}, Object.create(Date.prototype)]) {
    const bad = harness({responses: {insert: {rows: [insertedRow({createdAt})]}}});
    await assert.rejects(insertion(bad), codeIs('INTERNAL_ERROR')); rolledBack(bad);
  }
  assert.equal(custom, 0);
});

test('[35] second sequential insert poisons even if its rejection is caught', async () => {
  const h = harness(); await assert.rejects(h.repo.withTransaction(async tx => {
    await tx.lockIdentity(ACTOR, DIGEST); await tx.insert(record()); await assert.rejects(tx.insert(record({sessionId: 'second'})), codeIs('INTERNAL_ERROR'));
  }), codeIs('INTERNAL_ERROR'));
  assert.equal(count(h, 'insert'), 1); rolledBack(h);
});

test('[36] insertion reserves its only slot before await to prevent a racing query', async () => {
  const gate = deferred(), entered = deferred(), h = harness({responses: {insert: () => {entered.resolve(); return gate.promise;}}});
  await assert.rejects(h.repo.withTransaction(async tx => {
    await tx.lockIdentity(ACTOR, DIGEST); const first = tx.insert(record()); await entered.promise;
    await assert.rejects(tx.insert(record()), codeIs('INTERNAL_ERROR')); gate.resolve({rows: [insertedRow()]});
    await assert.rejects(first, codeIs('INTERNAL_ERROR'));
  }), codeIs('INTERNAL_ERROR'));
  assert.equal(count(h, 'insert'), 1); rolledBack(h);
});

test('[37] business exceptions retain identity through rollback and one normal release', async () => {
  for (const failure of [new DomainError('CONSENT_REQUIRED'), new Error('business failure'), Object.freeze({business: true})]) {
    const h = harness(); await assert.rejects(h.repo.withTransaction(async tx => {await tx.lockIdentity(ACTOR, DIGEST); throw failure;}), same(failure));
    rolledBack(h);
  }
});

test('[38] swallowed driver and port failures block COMMIT and retain the first error', async () => {
  const failure = new Error('insert transport failed'), h = harness({responses: {insert: () => {throw failure;}}});
  await assert.rejects(h.repo.withTransaction(async tx => {
    await tx.lockIdentity(ACTOR, DIGEST); await assert.rejects(tx.insert(record()), same(failure));
    await assert.rejects(tx.consentReader.findLatestForOwner(ACTOR.userId), codeIs('INTERNAL_ERROR'));
  }), same(failure)); rolledBack(h); assert.equal(count(h, 'consent'), 0);
});

test('[39] pool.connect rejection retains identity with no client release', async () => {
  const failure = new Error('connect failed'), h = harness({connectError: failure});
  await assert.rejects(insertion(h), same(failure)); assert.equal(h.connects, 1); assert.equal(h.calls.length, 0); assert.equal(h.releases.length, 0);
});

test('[40] BEGIN failure discards once and never invokes work or retries', async () => {
  const failure = new Error('begin failed'), h = harness({responses: {begin: () => {throw failure;}}}); let work = 0;
  await assert.rejects(h.repo.withTransaction(async () => {work++;}), same(failure));
  assert.deepEqual(kinds(h), ['begin']); assert.equal(work, 0); assert.equal(h.releases.length, 1); assert.ok(h.releases[0][0] instanceof Error);
});

test('[41] uncertain COMMIT transport failure discards with no retry or rollback claim', async () => {
  const failure = new Error('commit reply lost'), h = harness({responses: {commit: () => {throw failure;}}});
  await assert.rejects(insertion(h), same(failure));
  assert.deepEqual(kinds(h), ['begin', 'owner', 'authLock', 'insert', 'commit']);
  assert.equal(h.connects, 1); assert.equal(count(h, 'rollback'), 0); assert.equal(h.releases.length, 1); assert.ok(h.releases[0][0] instanceof Error);
});

test('[42] failed ROLLBACK discards with a fixed cleanup error while preserving the primary', async () => {
  const rollback = new Error('rollback failed');
  for (const primary of [new DomainError('CONSENT_REQUIRED'), new Error('business failed'), Object.freeze({business: true})]) {
    const h = harness({responses: {rollback: () => {throw rollback;}}});
    await assert.rejects(h.repo.withTransaction(async () => {throw primary;}), same(primary));
    rolledBack(h, true); assert.ok(codeIs('INTERNAL_ERROR')(h.releases[0][0]));
    assert.notEqual(h.releases[0][0], rollback); assert.notEqual(h.releases[0][0], primary);
  }
  const driver = new Error('insert failed'), h = harness({responses: {insert: () => {throw driver;}, rollback: () => {throw rollback;}}});
  await assert.rejects(insertion(h), same(driver)); rolledBack(h, true);
});

test('[43] successful path releases once without arguments and exposes release failure', async () => {
  const failure = new Error('release failed'), h = harness({releaseError: failure});
  await assert.rejects(insertion(h), same(failure)); assert.equal(count(h, 'commit'), 1); assert.deepEqual(h.releases, [[]]);
});

test('[44] release failure never masks business, driver, COMMIT or rollback-associated primary', async () => {
  const cleanup = new Error('release failed');
  for (const kind of ['business', 'insert', 'commit', 'rollback']) {
    const primary = new Error(`${kind} primary`), responses = {};
    if (kind === 'insert' || kind === 'commit') responses[kind] = () => {throw primary;};
    if (kind === 'rollback') responses.rollback = () => {throw new Error('rollback failed');};
    const h = harness({releaseError: cleanup, responses});
    const run = kind === 'business' || kind === 'rollback'
      ? h.repo.withTransaction(async () => {throw primary;}) : insertion(h);
    await assert.rejects(run, same(primary)); assert.equal(h.releases.length, 1);
    if (kind === 'rollback') {rolledBack(h, true); assert.ok(codeIs('INTERNAL_ERROR')(h.releases[0][0]));}
  }
});

test('[45] every escaped capability is closed after COMMIT or ROLLBACK', async () => {
  for (const failure of [false, true]) {
    const h = harness(); let escaped;
    const run = h.repo.withTransaction(async tx => {escaped = tx; await tx.lockIdentity(ACTOR, DIGEST); if (failure) throw new Error('work');});
    if (failure) await assert.rejects(run); else await run;
    const before = h.calls.length;
    for (const operation of [() => escaped.lockIdentity(ACTOR, DIGEST), () => escaped.sessionReader.findByTokenDigest(DIGEST),
      () => escaped.consentReader.findLatestForOwner(ACTOR.userId), () => escaped.insert(record())]) {
      await assert.rejects(operation(), codeIs('INTERNAL_ERROR'));
    }
    assert.equal(h.calls.length, before); assert.equal(h.releases.length, 1);
  }
});

test('[46] abandoned owner or auth lock closes before recovery, issuing no next query', async () => {
  for (const kind of ['owner', 'authLock']) {
    const gate = deferred(), entered = deferred(), h = harness({responses: {[kind]: () => {entered.resolve(); return gate.promise;}}}); let late;
    const completion = h.repo.withTransaction(async tx => {late = tx.lockIdentity(ACTOR, DIGEST); await entered.promise; return 'early';});
    await assert.rejects(completion, codeIs('INTERNAL_ERROR')); rolledBack(h, true);
    const before = h.calls.length, observed = assert.rejects(late, codeIs('INTERNAL_ERROR'));
    gate.resolve({rows: [{id: kind === 'owner' ? ACTOR.userId : ACTOR.sessionId}]}); await observed;
    assert.equal(h.calls.length, before); assert.equal(count(h, 'authLock'), kind === 'owner' ? 0 : 1);
    assert.equal(count(h, 'commit'), 0); assert.equal(h.releases.length, 1);
  }
});

test('[47] abandoned auth and consent reads recover after closure without later SQL', async () => {
  for (const kind of ['auth', 'consent']) {
    const gate = deferred(), entered = deferred(), h = harness({responses: {[kind]: () => {entered.resolve(); return gate.promise;}}}); let late;
    const completion = h.repo.withTransaction(async tx => {await tx.lockIdentity(ACTOR, DIGEST);
      late = kind === 'auth' ? tx.sessionReader.findByTokenDigest(DIGEST) : tx.consentReader.findLatestForOwner(ACTOR.userId);
      await entered.promise; return 'early';});
    await assert.rejects(completion, codeIs('INTERNAL_ERROR')); rolledBack(h, true);
    const before = h.calls.length, observed = assert.rejects(late, codeIs('INTERNAL_ERROR'));
    gate.resolve({rows: [kind === 'auth' ? authRow() : consentRow()]}); await observed;
    assert.equal(h.calls.length, before); assert.equal(count(h, 'insert'), 0);
  }
});

test('[48] abandoned insertion and late driver rejection stay observed without COMMIT', async () => {
  for (const rejects of [false, true]) {
    const gate = deferred(), entered = deferred(), failure = new Error('late insert failed'); let late;
    const h = harness({responses: {insert: () => {entered.resolve(); return gate.promise;}}});
    const completion = h.repo.withTransaction(async tx => {await tx.lockIdentity(ACTOR, DIGEST); late = tx.insert(record()); await entered.promise;});
    await assert.rejects(completion, codeIs('INTERNAL_ERROR')); rolledBack(h, true);
    const before = h.calls.length, observed = assert.rejects(late, rejects ? same(failure) : codeIs('INTERNAL_ERROR'));
    if (rejects) gate.reject(failure); else gate.resolve({rows: [insertedRow()]}); await observed;
    assert.equal(h.calls.length, before); assert.equal(count(h, 'insert'), 1); assert.equal(count(h, 'commit'), 0);
  }
});

test('[49] concurrent transactions keep clients, identities and insert slots independent', async () => {
  const actorB = {...ACTOR, userId: 'owner_b', sessionId: 'session_b'}, digestB = 'b'.repeat(64);
  const hA = harness(), hB = harness({actor: actorB, digest: digestB}), gateA = deferred(), gateB = deferred(), readyA = deferred(), readyB = deferred();
  const clients = [hA.client, hB.client]; let connects = 0;
  const pool = {connect() {assert.equal(this, pool); return Promise.resolve(clients[connects++]);}};
  const repo = createPgExpressionSessionCreationTransactions(pool);
  const a = repo.withTransaction(async tx => {await tx.lockIdentity(ACTOR, DIGEST); readyA.resolve(); await gateA.promise; return tx.insert(record());});
  const b = repo.withTransaction(async tx => {await tx.lockIdentity(actorB, digestB); readyB.resolve(); await gateB.promise;
    return tx.insert(record({sessionId: 'created_b', ownerId: actorB.userId}));});
  await Promise.all([readyA.promise, readyB.promise]); gateB.resolve();
  assert.equal((await b).ownerId, actorB.userId); assert.equal(count(hA, 'commit'), 0); gateA.resolve(); assert.deepEqual(await a, record());
  assert.equal(connects, 2); assert.equal(count(hA, 'insert'), 1); assert.equal(count(hB, 'insert'), 1);
  assert.deepEqual(hA.releases, [[]]); assert.deepEqual(hB.releases, [[]]);
  assert.deepEqual(hB.calls.find(call => call.kind === 'authLock').values, [actorB.sessionId, actorB.userId, digestB]);
});

test('[50] real creation core and adapter succeed with explicit current cloud consent', async () => {
  const h = harness(); const value = await core(h);
  assert.deepEqual(value, {sessionId: ID, createdAt: new Date(NOW).toISOString()}); assert.ok(Object.isFrozen(value));
  assert.deepEqual(kinds(h), ['begin', 'owner', 'authLock', 'auth', 'consent', 'auth', 'insert', 'auth', 'consent', 'auth', 'commit']);
  assert.equal(h.authReads, 4); assert.equal(h.consentReads, 2); assert.equal(count(h, 'insert'), 1); assert.deepEqual(h.releases, [[]]);
  assert.deepEqual(h.calls.find(call => call.kind === 'insert').values, [ID, ACTOR.userId, new Date(NOW).toISOString()]);
  assert.ok(h.calls.every(call => !/INSERT INTO (?:auth_sessions|consent_records)|UPDATE |DELETE /i.test(call.text)));
  assert.ok(h.calls.every(call => call.values.every(value => !value.includes(TOKEN) && !value.includes('must_not_write'))));
});

test('[51] real core maps missing or revoked consent to 403 and changed sequence to 409', async () => {
  for (const phase of [1, 2]) for (const mode of ['missing', 'revoked', 'sequence']) {
    const h = harness({responses: {consent: ({consentReads}) => ({rows: consentReads !== phase ? [consentRow()]
      : mode === 'missing' ? [] : [consentRow(ACTOR, mode === 'sequence' ? {sequence: '8'} : {granted: false, revokedAt: new Date(NOW - 10)})]})}});
    await assert.rejects(core(h), codeIs(mode === 'sequence' ? 'REVISION_CONFLICT' : 'CONSENT_REQUIRED'));
    assert.equal(count(h, 'insert'), phase === 1 ? 0 : 1); rolledBack(h);
  }
});

test('[52] real core reauthenticates after locks and I/O; revoked or disabled auth is 401', async () => {
  for (const phase of [1, 2, 3, 4]) for (const mode of ['missing', 'revoked', 'disabled']) {
    const h = harness({responses: {auth: ({authReads}) => ({rows: authReads !== phase ? [authRow()]
      : mode === 'missing' ? [] : [authRow(ACTOR, DIGEST, mode === 'revoked' ? {revokedAt: new Date(NOW - 10)} : {ownerDisabledAt: new Date(NOW - 10)})]})}});
    await assert.rejects(core(h), codeIs('AUTH_REQUIRED')); assert.equal(count(h, 'insert'), phase <= 2 ? 0 : 1); rolledBack(h);
  }
});

test('[53] real core insert transport error is preserved with rollback and no content/credential writes', async () => {
  const failure = new Error('core insert failed'), h = harness({responses: {insert: () => {throw failure;}}});
  await assert.rejects(core(h), same(failure)); assert.equal(count(h, 'insert'), 1); rolledBack(h);
  assert.equal(h.authReads, 2); assert.equal(h.consentReads, 1);
  assert.ok(h.calls.every(call => call.values.every(value => !value.includes(TOKEN))));
});

test('[54] real core COMMIT transport error retains identity and discards without retry', async () => {
  const failure = new Error('core commit reply lost'), h = harness({responses: {commit: () => {throw failure;}}});
  await assert.rejects(core(h), same(failure)); assert.equal(count(h, 'insert'), 1); assert.equal(count(h, 'commit'), 1);
  assert.equal(count(h, 'rollback'), 0); assert.equal(h.connects, 1); assert.equal(h.releases.length, 1); assert.ok(h.releases[0][0] instanceof Error);
});
