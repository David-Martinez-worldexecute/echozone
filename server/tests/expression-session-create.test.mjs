import test from 'node:test';
import assert from 'node:assert/strict';
import {createExpressionSession, parseExpressionSessionCreation} from '../src/modules/sessions/create-service.ts';
import {digestSessionToken} from '../src/modules/auth/session-token.ts';
import {DomainError} from '../src/core/errors.ts';

const NOW = 1796540000000;
const TOKEN = Buffer.alloc(32, 7).toString('base64url');
const ACTOR = Object.freeze({kind: 'authenticated', userId: 'owner_a', sessionId: 'session_a'});
const ID = 'exp-session_server_a';
const command = (patch = {}) => ({cloudSave: true, expectedConsentSequence: 1, ...patch});
const consent = (patch = {}) => ({ownerId: ACTOR.userId, scope: 'cloud-save', sequence: 1,
  granted: true, createdAt: NOW - 1000, revokedAt: null, expiresAt: null, ...patch});
const authentication = (patch = {}) => ({id: ACTOR.sessionId, ownerId: ACTOR.userId,
  tokenDigest: digestSessionToken(TOKEN), createdAt: NOW - 10000, expiresAt: NOW + 10000,
  revokedAt: null, owner: {id: ACTOR.userId, disabledAt: null}, ...patch});
const codeIs = code => error => {
  assert(error instanceof DomainError);
  assert.equal(error.code, code);
  return true;
};
const sameError = expected => actual => {assert.equal(actual, expected); return true;};
function deferred() {
  let resolve, reject;
  const promise = new Promise((yes, no) => {resolve = yes; reject = no;});
  return {promise, resolve, reject};
}
function accessor(base, key, observe) {
  Object.defineProperty(base, key, {configurable: true, enumerable: true, get: observe});
  return base;
}
function poisonProxy(target, observe) {
  // Promise resolution reads then before the service sees the value. Let these
  // non-thenable fixtures reach the core; all other observable traps still fail.
  return new Proxy(target, {get(_target, key) {return key === 'then' ? undefined : observe();},
    getPrototypeOf: observe, ownKeys: observe, getOwnPropertyDescriptor: observe});
}

// A finite in-memory transaction port, not a database or an HTTP fixture.
// Every invocation fixes the same NOW for session, consent and service clocks.
function fixture(options = {}) {
  const f = {events: [], pending: [], staged: [], committed: [], now: NOW, auth: authentication(),
    rows: [consent()], authCalls: 0, readCalls: 0, insertCalls: 0, idCalls: 0, tx: undefined};
  async function stage(name, value) {
    f.events.push(name);
    if (options.hooks && Object.hasOwn(options.hooks, name)) await options.hooks[name](f, value);
    if (options.failAt === name) throw options.failure;
  }
  const transactions = {async withTransaction(work) {
    assert.equal(this, transactions);
    await stage('begin');
    const sessionReader = {async findByTokenDigest(digest) {
      assert.equal(this, sessionReader); assert.equal(digest, digestSessionToken(TOKEN));
      assert(++f.authCalls <= 4, 'authentication must stay finite');
      await stage('auth:' + f.authCalls);
      return Object.hasOwn(options, 'authResult') ? options.authResult(f) : {...f.auth, owner: {...f.auth.owner}};
    }};
    const consentReader = {async findLatestForOwner(ownerId) {
      assert.equal(this, consentReader); assert.equal(ownerId, ACTOR.userId);
      assert(++f.readCalls <= 2, 'consent reads must stay finite');
      await stage('consent:' + f.readCalls);
      return Object.hasOwn(options, 'consentResult') ? options.consentResult(f) : f.rows;
    }};
    const tx = {async lockIdentity(actor, digest) {
      assert.equal(this, tx); assert.deepEqual(actor, ACTOR); assert(Object.isFrozen(actor));
      assert.equal(digest, digestSessionToken(TOKEN)); await stage('lock');
    }, sessionReader, consentReader, async insert(record) {
      assert.equal(this, tx); assert(++f.insertCalls <= 1, 'a creation inserts at most once');
      assert(Object.isFrozen(record)); assert.deepEqual(Reflect.ownKeys(record).sort(), ['createdAt', 'ownerId', 'sessionId']);
      f.pending.push(record); f.staged.push(record);
      await stage('insert', record);
      return Object.hasOwn(options, 'insertResult') ? options.insertResult(record, f) : {...record};
    }};
    f.tx = tx;
    try {
      if (options.configure) options.configure(tx, f);
      const value = await work(tx);
      await stage('before-commit', value);
      f.committed.push(...f.pending); f.pending.length = 0;
      f.events.push('commit');
      return value;
    } catch (error) {
      f.pending.length = 0; f.events.push('rollback'); throw error;
    }
  }};
  f.transactions = transactions;
  // Argument count preserves explicit undefined; it is not an omitted command.
  f.run = (...args) => createExpressionSession(ACTOR, TOKEN, args.length ? args[0] : command(), transactions,
    args.length > 1 ? args[1] : () => f.now,
    args.length > 2 ? args[2] : () => {f.idCalls++; return ID;});
  return f;
}
function rolledBack(f, inserts = 0) {
  assert.equal(f.insertCalls, inserts);
  assert.equal(f.pending.length, 0); assert.equal(f.committed.length, 0);
  assert.equal(f.events.at(-1), 'rollback'); assert(!f.events.includes('commit'));
}

// These are static registrations. The author does not import or execute this file.
test('the explicit two-field command is detached and frozen, including a null prototype', () => {
  for (const input of [command(), Object.assign(Object.create(null), command({expectedConsentSequence: Number.MAX_SAFE_INTEGER}))]) {
    const parsed = parseExpressionSessionCreation(input);
    assert.deepEqual({...parsed}, {...input}); assert.notEqual(parsed, input); assert(Object.isFrozen(parsed));
    assert.deepEqual(Reflect.ownKeys(parsed).sort(), ['cloudSave', 'expectedConsentSequence']);
  }
});

test('all missing, primitive, coercible and unsafe request values are INPUT_INVALID before begin', async () => {
  const invalid = [undefined, null, false, 0, 'save', [], () => command(), {}, {cloudSave: true},
    {expectedConsentSequence: 1}, command({cloudSave: false}), command({cloudSave: 1}),
    command({cloudSave: 'true'}), command({cloudSave: new Boolean(true)})];
  for (const value of [undefined, null, false, '1', 0, -0, -1, 0.5, NaN, Infinity, -Infinity,
    Number.MAX_SAFE_INTEGER + 1, 1n, new Number(1)]) invalid.push(command({expectedConsentSequence: value}));
  for (const input of invalid) {
    assert.throws(() => parseExpressionSessionCreation(input), codeIs('INPUT_INVALID'));
    const f = fixture(); await assert.rejects(() => f.run(input), codeIs('INPUT_INVALID')); assert.deepEqual(f.events, []);
  }
});

test('owner, content, client ID, time, AI flags and hidden or symbol request fields are closed out', async () => {
  const invalid = ['ownerId', 'sessionId', 'content', 'createdAt', 'aiAnalysis', '__proto__'].map(key => {
    const input = command(); Object.defineProperty(input, key, {value: 'client', enumerable: true}); return input;
  });
  const hidden = command(); Object.defineProperty(hidden, 'hidden', {value: 1}); invalid.push(hidden);
  invalid.push({...command(), [Symbol('extra')]: 1});
  for (const input of invalid) {
    const f = fixture(); await assert.rejects(() => f.run(input), codeIs('INPUT_INVALID')); assert.deepEqual(f.events, []);
  }
});

test('request accessors, proxies and inherited or polluted prototypes never execute user traps', async () => {
  let observed = 0;
  const observe = () => {observed++; throw new Error('unexpected request trap');};
  const revoked = Proxy.revocable(command(), {}); revoked.revoke();
  const invalid = [accessor(command(), 'cloudSave', observe), accessor(command(), 'expectedConsentSequence', observe),
    poisonProxy(command(), observe), revoked.proxy, Object.create(command()),
    Object.assign(Object.create({polluted: true}), command())];
  for (const input of invalid) {
    const f = fixture(); await assert.rejects(() => f.run(input), codeIs('INPUT_INVALID')); assert.deepEqual(f.events, []);
  }
  assert.equal(observed, 0);
});

test('a normal explicit save stages exactly one server record and commits a frozen two-field view', async () => {
  const f = fixture(); const view = await f.run();
  assert.deepEqual(view, {sessionId: ID, createdAt: new Date(NOW).toISOString()}); assert(Object.isFrozen(view));
  assert.deepEqual(Reflect.ownKeys(view).sort(), ['createdAt', 'sessionId']);
  assert.deepEqual(f.committed, [{sessionId: ID, ownerId: ACTOR.userId, createdAt: NOW}]);
  assert.equal(f.pending.length, 0); assert.equal(f.idCalls, 1);
  assert.deepEqual(f.events, ['begin', 'lock', 'auth:1', 'consent:1', 'auth:2', 'insert',
    'auth:3', 'consent:2', 'auth:4', 'before-commit', 'commit']);
});

test('there is no default save, AI permission substitute or AI service in the creation port', async () => {
  for (const input of [undefined, {}, {aiAnalysis: true, expectedConsentSequence: 1}, command({cloudSave: false})]) {
    const f = fixture(); await assert.rejects(() => f.run(input), codeIs('INPUT_INVALID')); assert.deepEqual(f.events, []);
  }
  const f = fixture(); let aiCalls = 0;
  Object.defineProperty(f.transactions, 'ai', {get() {aiCalls++; throw new Error('AI must not be read');}});
  await f.run(); assert.equal(aiCalls, 0);
  assert.deepEqual(Reflect.ownKeys(f.staged[0]).sort(), ['createdAt', 'ownerId', 'sessionId']);
});

test('invalid principals, identity accessors, proxy identities and newline identities never begin', async () => {
  let observed = 0; const observe = () => {observed++; throw new Error('principal trap');};
  const invalid = [undefined, null, [], {}, {...ACTOR, kind: 'anonymous'}, {...ACTOR, userId: 'owner_a\n'},
    {...ACTOR, sessionId: 'session_a\n'}, {...ACTOR, userId: 'x'.repeat(101)},
    Object.create(ACTOR), accessor({...ACTOR}, 'userId', observe), poisonProxy({...ACTOR}, observe)];
  for (const actor of invalid) {
    const f = fixture(); await assert.rejects(() => createExpressionSession(actor, TOKEN, command(), f.transactions, () => NOW, () => ID), codeIs('AUTH_REQUIRED'));
    assert.deepEqual(f.events, []);
  }
  assert.equal(observed, 0);
});

test('invalid or noncanonical session tokens never begin and are not coerced', async () => {
  let observed = 0;
  const tokenObject = {toString() {observed++; return TOKEN;}};
  for (const token of [undefined, null, '', TOKEN + '=', TOKEN + '\n', TOKEN.slice(1), tokenObject, 1, false]) {
    const f = fixture(); await assert.rejects(() => createExpressionSession(ACTOR, token, command(), f.transactions, () => NOW, () => ID), codeIs('AUTH_REQUIRED'));
    assert.deepEqual(f.events, []);
  }
  assert.equal(observed, 0);
});

test('outer transaction methods and clock or ID callbacks require captured nonproxy own data', async () => {
  let observed = 0; const observe = () => {observed++; throw new Error('outer trap');};
  const good = async work => work({});
  for (const transactions of [null, {}, Object.create({withTransaction: good}),
    accessor({}, 'withTransaction', observe), {withTransaction: poisonProxy(good, observe)},
    poisonProxy({withTransaction: good}, observe)]) {
    await assert.rejects(() => createExpressionSession(ACTOR, TOKEN, command(), transactions, () => NOW, () => ID), codeIs('INTERNAL_ERROR'));
  }
  for (const [clock, id] of [[null, () => ID], [() => NOW, null], [poisonProxy(() => NOW, observe), () => ID], [() => NOW, poisonProxy(() => ID, observe)]]) {
    const f = fixture(); await assert.rejects(() => createExpressionSession(ACTOR, TOKEN, command(), f.transactions, clock, id), codeIs('INTERNAL_ERROR'));
    assert.deepEqual(f.events, []);
  }
  assert.equal(observed, 0);
});

test('every transaction receiver and method is admitted before lock without reading accessors or proxies', async () => {
  let observed = 0; const observe = () => {observed++; throw new Error('transaction trap');};
  const changes = [
    tx => accessor(tx, 'lockIdentity', observe), tx => accessor(tx, 'insert', observe),
    tx => accessor(tx, 'sessionReader', observe), tx => accessor(tx, 'consentReader', observe),
    tx => accessor(tx.sessionReader, 'findByTokenDigest', observe),
    tx => accessor(tx.consentReader, 'findLatestForOwner', observe),
    tx => {tx.sessionReader = Object.create({findByTokenDigest: tx.sessionReader.findByTokenDigest});},
    tx => {tx.consentReader = Object.create({findLatestForOwner: tx.consentReader.findLatestForOwner});},
    tx => {tx.insert = poisonProxy(tx.insert, observe);},
    tx => {tx.sessionReader = poisonProxy(tx.sessionReader, observe);},
    tx => {tx.consentReader = poisonProxy(tx.consentReader, observe);},
    tx => {const lock = tx.lockIdentity; delete tx.lockIdentity; Object.setPrototypeOf(tx, {lockIdentity: lock});},
  ];
  for (const configure of changes) {
    const f = fixture({configure}); await assert.rejects(() => f.run(), codeIs('INTERNAL_ERROR'));
    assert(!f.events.includes('lock')); rolledBack(f);
  }
  const transactionProxy = poisonProxy({}, observe);
  await assert.rejects(() => createExpressionSession(ACTOR, TOKEN, command(), {async withTransaction(work) {return work(transactionProxy);}}, () => NOW, () => ID), codeIs('INTERNAL_ERROR'));
  assert.equal(observed, 0);
});

test('missing, revoked, expired and AI-only permissions all require cloud-save consent before insert', async () => {
  for (const rows of [[], [consent({granted: false})], [consent({granted: false, revokedAt: NOW})],
    [consent({expiresAt: NOW})], [consent({scope: 'ai-analysis'})]]) {
    const f = fixture({consentResult: () => rows}); await assert.rejects(() => f.run(), codeIs('CONSENT_REQUIRED'));
    rolledBack(f); assert.equal(f.idCalls, 0);
  }
});

test('only a currently granted sequence conflicts; absent permission takes precedence over revision', async () => {
  const conflict = fixture({consentResult: () => [consent({sequence: 2})]});
  await assert.rejects(() => conflict.run(), codeIs('REVISION_CONFLICT')); rolledBack(conflict);
  const revoked = fixture({consentResult: () => [consent({sequence: 2, granted: false})]});
  await assert.rejects(() => revoked.run(), codeIs('CONSENT_REQUIRED')); rolledBack(revoked);
});

test('wrong-owner, wrong-scope, duplicate, malformed and future permission records fail as adapter data', async () => {
  const invalid = [null, {}, [null], [consent({ownerId: 'owner_b'})], [consent({scope: 'other'})],
    [consent(), consent()], [consent(), consent({scope: 'ai-analysis'}), consent()],
    [consent({sequence: 0})], [consent({sequence: Number.MAX_SAFE_INTEGER + 1})],
    [consent({granted: 'true'})], [consent({createdAt: NOW + 1})],
    [consent({revokedAt: NOW, granted: true})], [consent({expiresAt: NOW - 1000})],
    [consent({createdAt: NaN})], [consent({expiresAt: 8640000000000001})]];
  for (const rows of invalid) {
    const f = fixture({consentResult: () => rows}); await assert.rejects(() => f.run(), codeIs('INTERNAL_ERROR')); rolledBack(f);
  }
});

test('permission arrays use own bounded indices and never an unknown iterator or element getter', async () => {
  let observed = 0; const observe = () => {observed++; throw new Error('permission trap');};
  const getterArray = [consent()]; accessor(getterArray, '0', observe);
  const iteratorArray = [consent()]; accessor(iteratorArray, Symbol.iterator, observe);
  const hole = []; hole.length = 1;
  const invalid = [poisonProxy([consent()], observe), getterArray, hole,
    [accessor(consent(), 'granted', observe)], [poisonProxy(consent(), observe)],
    [Object.create(consent())], Object.setPrototypeOf([consent()], {polluted: true})];
  for (const rows of invalid) {
    const f = fixture({consentResult: () => rows}); await assert.rejects(() => f.run(), codeIs('INTERNAL_ERROR')); rolledBack(f);
  }
  const f = fixture({consentResult: () => iteratorArray}); await f.run(); assert.equal(f.committed.length, 1);
  assert.equal(observed, 0);
});

test('authentication rows and nested owners are snapped before the older resolver sees unknown data', async () => {
  let observed = 0; const observe = () => {observed++; throw new Error('authentication trap');};
  const invalid = [null, [], Object.create(authentication()), poisonProxy(authentication(), observe),
    accessor(authentication(), 'id', observe), authentication({owner: accessor({id: ACTOR.userId}, 'disabledAt', observe)}),
    authentication({owner: poisonProxy({id: ACTOR.userId, disabledAt: null}, observe)}),
    authentication({id: ACTOR.sessionId + '\n'}), authentication({ownerId: ACTOR.userId + '\n'}),
    authentication({owner: {id: ACTOR.userId + '\n', disabledAt: null}}),
    authentication({tokenDigest: digestSessionToken(TOKEN) + '\n'})];
  for (const row of invalid) {
    const f = fixture({authResult: () => row}); await assert.rejects(() => f.run(), codeIs('AUTH_REQUIRED')); rolledBack(f);
  }
  assert.equal(observed, 0);
});

test('valid credentials for another owner or another auth-session never impersonate the supplied actor', async () => {
  for (const row of [authentication({id: 'session_b'}), authentication({ownerId: 'owner_b', owner: {id: 'owner_b', disabledAt: null}})]) {
    const f = fixture({authResult: () => row}); await assert.rejects(() => f.run(), codeIs('AUTH_REQUIRED')); rolledBack(f);
    assert.equal(f.readCalls, 0);
  }
});

test('expired, revoked, disabled, future and digest-mismatched credentials fail before permission read', async () => {
  const invalid = [authentication({expiresAt: NOW}), authentication({revokedAt: NOW}),
    authentication({owner: {id: ACTOR.userId, disabledAt: NOW}}), authentication({createdAt: NOW + 1}),
    authentication({tokenDigest: 'a'.repeat(64)}), authentication({createdAt: 1.5}),
    authentication({expiresAt: 8640000000000001})];
  for (const row of invalid) {
    const f = fixture({authResult: () => row}); await assert.rejects(() => f.run(), codeIs('AUTH_REQUIRED'));
    rolledBack(f); assert.equal(f.readCalls, 0);
  }
});

test('session revocation during the first permission I/O is rechecked before ID or insert', async () => {
  const f = fixture({hooks: {'consent:1': state => {state.auth.revokedAt = NOW;}}});
  await assert.rejects(() => f.run(), codeIs('AUTH_REQUIRED')); rolledBack(f); assert.equal(f.idCalls, 0);
});

test('owner, auth-session and account changes during first permission I/O never reach insert', async () => {
  for (const change of [state => {state.auth.id = 'session_b';},
    state => {state.auth.ownerId = 'owner_b'; state.auth.owner.id = 'owner_b';},
    state => {state.auth.owner.disabledAt = NOW;}]) {
    const f = fixture({hooks: {'consent:1': change}}); await assert.rejects(() => f.run(), codeIs('AUTH_REQUIRED')); rolledBack(f);
  }
});

test('identity or account changes during insert roll back the single staged record', async () => {
  for (const change of [state => {state.auth.revokedAt = NOW;}, state => {state.auth.owner.disabledAt = NOW;},
    state => {state.auth.id = 'session_b';}, state => {state.auth.ownerId = 'owner_b'; state.auth.owner.id = 'owner_b';}]) {
    const f = fixture({hooks: {insert: change}}); await assert.rejects(() => f.run(), codeIs('AUTH_REQUIRED')); rolledBack(f, 1);
  }
});

test('permission removal or revocation during insert is re-read and rolls back', async () => {
  for (const rows of [[], [consent({granted: false, revokedAt: NOW})], [consent({scope: 'ai-analysis'})]]) {
    const f = fixture({hooks: {insert: state => {state.rows = rows;}}});
    await assert.rejects(() => f.run(), codeIs('CONSENT_REQUIRED')); rolledBack(f, 1);
  }
});

test('a new still-granted sequence after insert conflicts and rolls back', async () => {
  const f = fixture({hooks: {insert: state => {state.rows = [consent({sequence: 2})];}}});
  await assert.rejects(() => f.run(), codeIs('REVISION_CONFLICT')); rolledBack(f, 1);
});

test('session or permission expiry while insert is pending is evaluated at completion', async () => {
  for (const expiry of ['session', 'consent']) {
    const f = fixture({hooks: {insert: state => {state.now = NOW + 1;}}});
    if (expiry === 'session') f.auth.expiresAt = NOW + 1;
    else f.rows = [consent({expiresAt: NOW + 1})];
    await assert.rejects(() => f.run(), codeIs(expiry === 'session' ? 'AUTH_REQUIRED' : 'CONSENT_REQUIRED'));
    rolledBack(f, 1);
  }
});

test('first and second permission I/O use later session and permission expiry checks', async () => {
  for (const stage of ['consent:1', 'consent:2']) {
    for (const expiry of ['session', 'consent']) {
      const f = fixture({hooks: {[stage]: state => {state.now = NOW + 1;}}});
      if (expiry === 'session') f.auth.expiresAt = NOW + 1;
      else f.rows = [consent({expiresAt: NOW + 1})];
      await assert.rejects(() => f.run(), codeIs(expiry === 'session' ? 'AUTH_REQUIRED' : 'CONSENT_REQUIRED'));
      rolledBack(f, stage === 'consent:1' ? 0 : 1);
    }
  }
});

test('request and actor data admitted before asynchronous transaction entry stay detached', async () => {
  const actor = {...ACTOR}, input = command(), begin = deferred(), release = deferred();
  const f = fixture({hooks: {begin: async () => {begin.resolve(); await release.promise;}}});
  const promise = createExpressionSession(actor, TOKEN, input, f.transactions, () => NOW, () => ID);
  await begin.promise;
  actor.userId = 'owner_b'; actor.sessionId = 'session_b'; input.cloudSave = false; input.expectedConsentSequence = 2;
  release.resolve(); const view = await promise;
  assert.equal(view.sessionId, ID); assert.equal(f.committed[0].ownerId, ACTOR.userId);
});

test('captured outer and transaction methods survive replacements across asynchronous boundaries', async () => {
  const begin = deferred(), release = deferred(); let replacements = 0;
  const replacement = () => {replacements++; throw new Error('replacement called');};
  const f = fixture({hooks: {
    begin: async () => {begin.resolve(); await release.promise;},
    lock: state => {
      state.tx.lockIdentity = replacement; state.tx.insert = replacement;
      state.tx.sessionReader.findByTokenDigest = replacement;
      state.tx.consentReader.findLatestForOwner = replacement;
      state.tx.sessionReader = {}; state.tx.consentReader = {};
    },
  }});
  const promise = f.run(); await begin.promise;
  f.transactions.withTransaction = replacement;
  release.resolve(); await promise;
  assert.equal(f.committed.length, 1); assert.equal(replacements, 0);
});

test('Reflect.apply keeps original receivers and ignores call getters on every captured function', async () => {
  let callReads = 0; const observe = () => {callReads++; throw new Error('function.call read');};
  const f = fixture({configure(tx) {
    for (const fn of [tx.lockIdentity, tx.insert, tx.sessionReader.findByTokenDigest, tx.consentReader.findLatestForOwner]) accessor(fn, 'call', observe);
  }});
  accessor(f.transactions.withTransaction, 'call', observe);
  const clock = () => NOW, id = () => ID; accessor(clock, 'call', observe); accessor(id, 'call', observe);
  await f.run(command(), clock, id);
  assert.equal(callReads, 0); assert.equal(f.committed.length, 1);
});

test('server ID output must be ASCII one to one hundred with no trailing newline or coercion', async () => {
  let coerced = 0;
  for (const id of [undefined, null, '', 'x'.repeat(101), ID + '\n', ID + '\r', ID + '\r\n', 'space id',
    '汉字', 'a.b', 'a/b', 1, {toString() {coerced++; return ID;}}]) {
    const f = fixture(); await assert.rejects(() => f.run(command(), () => NOW, () => id), codeIs('INTERNAL_ERROR'));
    rolledBack(f);
  }
  assert.equal(coerced, 0);
});

test('default IDs are server-generated exp-session UUIDs, and caller-owned content has no path', async () => {
  const a = fixture(), b = fixture();
  const first = await createExpressionSession(ACTOR, TOKEN, command(), a.transactions, () => NOW);
  const second = await createExpressionSession(ACTOR, TOKEN, command(), b.transactions, () => NOW);
  for (const view of [first, second]) assert.match(view.sessionId, /^exp-session_[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.notEqual(first.sessionId, second.sessionId);
  assert.equal(a.committed.length, 1); assert.equal(b.committed.length, 1);
});

test('insert return must match the exact owner, generated ID and insertion time with exactly three fields', async () => {
  const malformed = [() => null, () => [], r => ({...r, ownerId: 'owner_b'}), r => ({...r, sessionId: 'other'}),
    r => ({...r, sessionId: r.sessionId + '\n'}), r => ({...r, createdAt: r.createdAt - 1}),
    r => ({...r, createdAt: r.createdAt + 1}), r => ({...r, createdAt: new Date(r.createdAt).toISOString()}),
    r => ({...r, createdAt: NaN}), r => ({...r, content: 'unexpected'}),
    r => ({...r, [Symbol('extra')]: true}), r => {const v = {...r}; Object.defineProperty(v, 'extra', {value: true}); return v;}];
  for (const insertResult of malformed) {
    const f = fixture({insertResult}); await assert.rejects(() => f.run(), codeIs('INTERNAL_ERROR')); rolledBack(f, 1);
  }
});

test('insert output accessors, proxies and inherited fields are rejected without evaluating traps', async () => {
  let observed = 0; const observe = () => {observed++; throw new Error('insert result trap');};
  for (const insertResult of [r => accessor({...r}, 'createdAt', observe), r => poisonProxy({...r}, observe),
    r => Object.create(r), r => Object.assign(Object.create({polluted: true}), r)]) {
    const f = fixture({insertResult}); await assert.rejects(() => f.run(), codeIs('INTERNAL_ERROR')); rolledBack(f, 1);
  }
  assert.equal(observed, 0);
});

test('every clock sample rejects noninteger, nonfinite or out-of-Date-range output', async () => {
  for (const value of [undefined, null, false, '1', 1.5, NaN, Infinity, -Infinity, 8640000000000001, -8640000000000001]) {
    for (let invalidAt = 1; invalidAt <= 4; invalidAt++) {
      let calls = 0; const f = fixture();
      await assert.rejects(() => f.run(command(), () => ++calls === invalidAt ? value : NOW), codeIs('INTERNAL_ERROR'));
      rolledBack(f, invalidAt <= 2 ? 0 : 1); assert.equal(calls, invalidAt);
    }
  }
});

test('clock rollback at any later authentication fails, but equal samples are allowed', async () => {
  for (let invalidAt = 2; invalidAt <= 4; invalidAt++) {
    let calls = 0; const f = fixture();
    await assert.rejects(() => f.run(command(), () => ++calls === invalidAt ? NOW - 1 : NOW), codeIs('INTERNAL_ERROR'));
    rolledBack(f, invalidAt === 2 ? 0 : 1); assert.equal(calls, invalidAt);
  }
  const f = fixture(); await f.run(command(), () => NOW); assert.equal(f.committed.length, 1);
});

test('each lock, auth, consent, insert and commit I/O exception reaches the wrapper unchanged without retry', async () => {
  for (const failAt of ['lock', 'auth:1', 'consent:1', 'auth:2', 'insert', 'auth:3', 'consent:2', 'auth:4', 'before-commit']) {
    const failure = new Error(failAt); const f = fixture({failAt, failure});
    await assert.rejects(() => f.run(), sameError(failure));
    assert.equal(f.events.filter(event => event === failAt).length, 1);
    rolledBack(f, ['insert', 'auth:3', 'consent:2', 'auth:4', 'before-commit'].includes(failAt) ? 1 : 0);
  }
});

test('clock and ID exceptions keep object or primitive identity and never trigger a retry', async () => {
  for (const failure of [new Error('callback failure'), Object.freeze({failure: true}), 'callback primitive']) {
    for (let failAt = 1; failAt <= 4; failAt++) {
      let calls = 0; const f = fixture();
      await assert.rejects(() => f.run(command(), () => {if (++calls === failAt) throw failure; return NOW;}), sameError(failure));
      assert.equal(calls, failAt); rolledBack(f, failAt <= 2 ? 0 : 1);
    }
    let calls = 0; const f = fixture();
    await assert.rejects(() => f.run(command(), () => NOW, () => {calls++; throw failure;}), sameError(failure));
    assert.equal(calls, 1); rolledBack(f);
  }
});

test('a transaction rejection before work or after work governs the outer rejection identity', async () => {
  for (const failure of [new Error('transaction failure'), Object.freeze({commitFailed: true})]) {
    let workCalls = 0;
    const transactions = {withTransaction() {workCalls++; throw failure;}};
    await assert.rejects(() => createExpressionSession(ACTOR, TOKEN, command(), transactions, () => NOW, () => ID), sameError(failure));
    assert.equal(workCalls, 1);
    const f = fixture({failAt: 'before-commit', failure}); await assert.rejects(() => f.run(), sameError(failure)); rolledBack(f, 1);
  }
});

test('the outer promise stays pending until a successful transaction commit settles', async () => {
  const reached = deferred(), release = deferred(); let settled = false;
  const f = fixture({hooks: {'before-commit': async () => {reached.resolve(); await release.promise;}}});
  const promise = f.run(); const observed = promise.then(() => {settled = true;}, () => {settled = true;});
  await reached.promise;
  assert.equal(settled, false); assert.equal(f.pending.length, 1); assert.equal(f.committed.length, 0);
  release.resolve(); const view = await promise; await observed;
  assert.equal(settled, true); assert.equal(view.sessionId, ID); assert.equal(f.committed.length, 1);
});

test('no-work, substituted-result and repeated-work transaction wrappers are not accepted as creation success', async () => {
  await assert.rejects(() => createExpressionSession(ACTOR, TOKEN, command(), {async withTransaction() {return Object.freeze({sessionId: ID, createdAt: new Date(NOW).toISOString()});}}, () => NOW, () => ID), codeIs('INTERNAL_ERROR'));
  for (const repeat of [false, true]) {
    const f = fixture(); const original = f.transactions.withTransaction;
    f.transactions.withTransaction = async function(work) {
      const value = await Reflect.apply(original, this, [async tx => {
        const first = await work(tx);
        if (repeat) await assert.rejects(() => work(tx), codeIs('INTERNAL_ERROR'));
        return first;
      }]);
      return repeat ? value : {...value};
    };
    await assert.rejects(() => f.run(), codeIs('INTERNAL_ERROR'));
    assert.equal(f.insertCalls, 1); assert.equal(f.authCalls, 4); assert.equal(f.readCalls, 2);
  }
});

test('permission data changed during reauthentication is interpreted only after that authentication', async () => {
  const first = [consent()];
  const f = fixture({consentResult: state => state.readCalls === 1 ? first : [consent()], hooks: {
    'auth:2': () => {first[0].granted = false; first[0].sequence = 2; first.push(consent({scope: 'ai-analysis'}));},
  }});
  await assert.rejects(() => f.run(), codeIs('CONSENT_REQUIRED')); rolledBack(f);
  assert.equal(first[0].granted, false); assert.equal(f.readCalls, 1);
});

test('null-prototype own data and maximum safe consent sequence or a hundred-character ID remain valid', async () => {
  const ownRecord = data => Object.assign(Object.create(null), data);
  const f = fixture({authResult: () => ownRecord({...authentication(), owner: ownRecord({id: ACTOR.userId, disabledAt: null})}),
    consentResult: () => [ownRecord(consent({sequence: Number.MAX_SAFE_INTEGER}))], insertResult: r => ownRecord(r)});
  const view = await createExpressionSession(ownRecord(ACTOR), TOKEN, ownRecord(command({expectedConsentSequence: Number.MAX_SAFE_INTEGER})),
    f.transactions, () => NOW, () => 'x'.repeat(100));
  assert.equal(view.sessionId, 'x'.repeat(100)); assert(Object.isFrozen(view)); assert.equal(f.committed.length, 1);
});

test('post-I/O authentication and permission results take priority over malformed consent or insert replies', async () => {
  let observed = 0; const observe = () => {observed++; throw new Error('malformed result trap');};
  for (const readAt of [1, 2]) {
    for (const bad of [null, {}, [accessor(consent(), 'granted', observe)], poisonProxy([consent()], observe)]) {
      const f = fixture({consentResult: state => state.readCalls === readAt ? bad : [consent()], hooks: {
        ['consent:' + readAt]: state => {state.auth.revokedAt = NOW;},
      }});
      await assert.rejects(() => f.run(), codeIs('AUTH_REQUIRED')); rolledBack(f, readAt === 1 ? 0 : 1);
      assert.equal(f.authCalls, readAt === 1 ? 2 : 4);
    }
  }
  for (const insertResult of [() => null, () => ({}), r => accessor({...r}, 'createdAt', observe), r => poisonProxy({...r}, observe)]) {
    const f = fixture({insertResult, hooks: {insert: state => {state.auth.revokedAt = NOW;}}});
    await assert.rejects(() => f.run(), codeIs('AUTH_REQUIRED')); rolledBack(f, 1);
    assert.equal(f.authCalls, 3);
  }
  for (const rows of [[], [consent({sequence: 2})]]) {
    const f = fixture({insertResult: () => null, hooks: {insert: state => {state.rows = rows;}}});
    await assert.rejects(() => f.run(), codeIs(rows.length ? 'REVISION_CONFLICT' : 'CONSENT_REQUIRED')); rolledBack(f, 1);
    assert.equal(f.authCalls, 4); assert.equal(f.readCalls, 2);
  }
  assert.equal(observed, 0);
});

test('a first work invocation after wrapper resolve or reject is closed before any transaction inspection', async () => {
  for (const rejectWrapper of [false, true]) {
    let saved, observed = 0; const failure = new Error('early wrapper rejection');
    const transactions = {withTransaction(work) {saved = work; return rejectWrapper ? Promise.reject(failure) : Promise.resolve(undefined);}};
    await assert.rejects(() => createExpressionSession(ACTOR, TOKEN, command(), transactions, () => NOW, () => ID),
      rejectWrapper ? sameError(failure) : codeIs('INTERNAL_ERROR'));
    const lateTx = poisonProxy({}, () => {observed++; throw new Error('late transaction touched');});
    await assert.rejects(() => saved(lateTx), codeIs('INTERNAL_ERROR'));
    assert.equal(observed, 0);
  }
});

// Resolve a specific port gate after the outer wrapper has already settled.
// No timers or event-loop timing thresholds: each order has an explicit promise.
async function premature(stageName, rejectWrapper) {
  const reached = deferred(), release = deferred(), wrapper = deferred();
  const failure = new Error('wrapper settled at ' + stageName); let running;
  const f = fixture({hooks: {[stageName]: async () => {reached.resolve(); await release.promise;}}});
  const original = f.transactions.withTransaction;
  f.transactions.withTransaction = function(work) {
    running = Reflect.apply(original, this, [work]);
    void running.catch(() => undefined); // Observe the ignored fixture work immediately.
    return wrapper.promise;
  };
  const promise = f.run();
  const outer = assert.rejects(promise, rejectWrapper ? sameError(failure) : codeIs('INTERNAL_ERROR'));
  await reached.promise;
  if (rejectWrapper) wrapper.reject(failure); else wrapper.resolve(undefined);
  await outer;
  const counts = [f.authCalls, f.readCalls, f.insertCalls, f.idCalls];
  assert.equal(f.committed.length, 0);
  release.resolve();
  await assert.rejects(running, codeIs('INTERNAL_ERROR'));
  assert.deepEqual([f.authCalls, f.readCalls, f.insertCalls, f.idCalls], counts);
  rolledBack(f, stageName === 'insert' || stageName === 'auth:3' || stageName === 'auth:4' || stageName === 'consent:2' ? 1 : 0);
  return f;
}

test('early wrapper completion closes pending lock and authentication continuations before further calls', async () => {
  for (const stageName of ['lock', 'auth:1', 'auth:2', 'auth:3', 'auth:4']) {
    for (const rejectWrapper of [false, true]) await premature(stageName, rejectWrapper);
  }
});

test('early wrapper completion closes either pending permission read before reauthentication or insert', async () => {
  for (const stageName of ['consent:1', 'consent:2']) {
    for (const rejectWrapper of [false, true]) await premature(stageName, rejectWrapper);
  }
});

test('closing during a pending insert issues no further reads and does not claim to retract the received record', async () => {
  for (const rejectWrapper of [false, true]) {
    const f = await premature('insert', rejectWrapper);
    assert.equal(f.staged.length, 1); assert.equal(f.authCalls, 2); assert.equal(f.readCalls, 1);
    assert.equal(f.insertCalls, 1); assert.equal(f.idCalls, 1); assert.equal(f.committed.length, 0);
  }
});
