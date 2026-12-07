import test from 'node:test';
import assert from 'node:assert/strict';
import {createAuthSessionIssuer} from '../src/modules/auth/login-service.ts';
import {hashPassword} from '../src/modules/auth/password.ts';
import {digestSessionToken} from '../src/modules/auth/session-token.ts';
import {DomainError} from '../src/core/errors.ts';

// All repositories and accounts in this file are synthetic. No DB or HTTP is used.
// Real default password verification and token generation stay enabled in every case.
const BOUNDED = Object.freeze({timeout: 10000});
const USER = 'user_login_synthetic';
const PASSWORD = ' Synthetic\ud800Password e\u0301 ';
const NOW = 1700000000000;
const LIFETIME = 1000;
const CONFIGURATION_ERROR = 'Explicit session login configuration required.';
let sharedHash;
function encodedPassword() {return sharedHash ??= hashPassword(PASSWORD);}
function policy(overrides = {}) {
  return {maxConcurrent: 2, maxAttempts: 4, windowMs: 10, clock: () => 0, ...overrides};
}
function configuration(overrides = {}) {
  return {lifetimeMs: LIFETIME, admission: policy(), ...overrides};
}
function syntheticRepository(encoded = 'synthetic-unusable-hash') {
  const state = {reads: 0, writes: [], credential: {id: USER, passwordHash: encoded, disabledAt: null}};
  const repository = {
    async findCredentialByUserId(userId) {
      state.reads++;
      assert.equal(userId, USER);
      return state.credential;
    },
    async appendIfCredentialMatches(record, expectedPasswordHash) {
      assert(expectedPasswordHash === encoded);
      state.writes.push(record);
      return true;
    }
  };
  return {repository, state};
}
function fixedConfiguration(error) {
  assert(error instanceof TypeError);
  assert.equal(error.message, CONFIGURATION_ERROR);
  return true;
}
function domain(code) {return error => error instanceof DomainError && error.code === code;}
const limited = domain('AUTH_RATE_LIMITED');
const auth = domain('AUTH_REQUIRED');
const internal = domain('INTERNAL_ERROR');
function deferred(t) {
  let resolve;
  const promise = new Promise(yes => {resolve = yes;});
  t.after(() => {resolve(undefined);});
  return {promise, resolve};
}
async function outcome(promise) {
  try {return {ok: true, value: await promise};}
  catch (reason) {return {ok: false, reason};}
}
async function sameFailure(promise, reason) {
  const result = await outcome(promise);
  assert.equal(result.ok, false);
  assert.strictEqual(result.reason, reason);
}
async function reached(checkpoint, pending) {
  await Promise.race([
    checkpoint.promise,
    pending.then(() => {throw new Error('Synthetic issue settled before its checkpoint.');})
  ]);
}
function sessionShape(result, record, createdAt = NOW, lifetimeMs = LIFETIME) {
  assert(Object.isFrozen(result));
  assert.deepEqual(Reflect.ownKeys(result).sort(), ['expiresAt', 'sessionId', 'token', 'userId']);
  assert.equal(result.userId, USER);
  assert.match(result.sessionId, /^asn_[a-f0-9-]{36}$/);
  assert(/^[A-Za-z0-9_-]{43}$/.test(result.token));
  assert.equal(result.expiresAt, new Date(createdAt + lifetimeMs).toISOString());
  assert(Object.isFrozen(record));
  assert.deepEqual(Reflect.ownKeys(record).sort(), ['createdAt', 'expiresAt', 'id', 'ownerId', 'tokenDigest']);
  assert.equal(record.ownerId, USER);
  assert.equal(record.id, result.sessionId);
  assert.equal(record.createdAt, createdAt);
  assert.equal(record.expiresAt, createdAt + lifetimeMs);
  assert.equal(record.tokenDigest, digestSessionToken(result.token));
  const persisted = JSON.stringify(record);
  assert(!persisted.includes(PASSWORD));
  assert(!persisted.includes(result.token));
}

// Construction and descriptor boundaries.
test('L01 configuration must be an explicit plain own-data object', BOUNDED, () => {
  const {repository} = syntheticRepository();
  class Settings {}
  for (const value of [undefined, null, false, 1, 'settings', [], () => {}, new Date(), new Settings()]) {
    assert.throws(() => createAuthSessionIssuer(repository, value), fixedConfiguration);
  }
});

test('L02 both configuration fields are required, including explicit undefined rejection', BOUNDED, () => {
  const {repository} = syntheticRepository();
  for (const key of ['lifetimeMs', 'admission']) {
    const absent = configuration();
    delete absent[key];
    assert.throws(() => createAuthSessionIssuer(repository, absent), fixedConfiguration);
    assert.throws(() => createAuthSessionIssuer(repository, configuration({[key]: undefined})), fixedConfiguration);
  }
});

test('L03 extra string, non-enumerable and symbol configuration fields fail', BOUNDED, () => {
  const {repository} = syntheticRepository();
  for (const key of ['extra', Symbol('extra')]) {
    const value = configuration();
    Object.defineProperty(value, key, {value: true});
    assert.throws(() => createAuthSessionIssuer(repository, value), fixedConfiguration);
  }
  assert.throws(() => createAuthSessionIssuer(repository, {...configuration(), verify: () => true}), fixedConfiguration);
});

test('L04 configuration field accessors are rejected without executing them', BOUNDED, () => {
  const {repository} = syntheticRepository();
  let getters = 0, setters = 0;
  for (const key of ['lifetimeMs', 'admission']) {
    for (const descriptor of [
      {get() {getters++; throw new Error('Synthetic getter.');}},
      {set() {setters++;}}
    ]) {
      const value = configuration();
      Object.defineProperty(value, key, descriptor);
      assert.throws(() => createAuthSessionIssuer(repository, value), fixedConfiguration);
    }
  }
  assert.equal(getters, 0);
  assert.equal(setters, 0);
});

test('L05 custom prototypes and inherited required fields fail', BOUNDED, () => {
  const {repository} = syntheticRepository();
  for (const value of [Object.create(configuration()), Object.assign(Object.create({extra: true}), configuration())]) {
    assert.throws(() => createAuthSessionIssuer(repository, value), fixedConfiguration);
  }
});

test('L06 lifetime is a positive safe integer with no coercion', BOUNDED, () => {
  const {repository} = syntheticRepository();
  for (const lifetimeMs of [0, -0, -1, 1.5, NaN, Infinity, -Infinity, Number.MAX_SAFE_INTEGER + 1, '1000', 1n, true, null, {}]) {
    assert.throws(() => createAuthSessionIssuer(repository, configuration({lifetimeMs})), fixedConfiguration);
  }
});

test('L07 ordinary, null-prototype and non-enumerable data support lifetime endpoints', BOUNDED, () => {
  const {repository} = syntheticRepository();
  for (const lifetimeMs of [1, Number.MAX_SAFE_INTEGER]) {
    const value = Object.create(null);
    Object.defineProperties(value, {lifetimeMs: {value: lifetimeMs}, admission: {value: policy()}});
    assert.equal(typeof createAuthSessionIssuer(repository, value).issue, 'function');
    assert.equal(typeof createAuthSessionIssuer(repository, Object.freeze(configuration({lifetimeMs}))).issue, 'function');
  }
});

test('L08 admission uses existing strict capture and maps construction errors consistently', BOUNDED, () => {
  const {repository} = syntheticRepository();
  let gets = 0;
  const accessor = policy();
  Object.defineProperty(accessor, 'maxAttempts', {get() {gets++; throw new Error('Synthetic policy getter.');}});
  for (const admission of [null, [], {}, policy({maxConcurrent: 0}), policy({maxAttempts: 1.5}), policy({windowMs: -1}), policy({clock: null}), {...policy(), extra: true}, {...policy(), [Symbol('policy')]: true}, Object.create(policy()), accessor]) {
    assert.throws(() => createAuthSessionIssuer(repository, configuration({admission})), fixedConfiguration);
  }
  assert.equal(gets, 0);
});

test('L09 throwing descriptor/prototype/key proxies and revoked configuration proxies use fixed TypeError', BOUNDED, () => {
  const {repository} = syntheticRepository();
  const marker = new Error('Synthetic configuration trap.');
  for (const handler of [
    {getPrototypeOf() {throw marker;}},
    {ownKeys() {throw marker;}},
    {getOwnPropertyDescriptor() {throw marker;}}
  ]) {
    assert.throws(() => createAuthSessionIssuer(repository, new Proxy(configuration(), handler)), fixedConfiguration);
  }
  const revoked = Proxy.revocable(configuration(), {});
  revoked.revoke();
  assert.throws(() => createAuthSessionIssuer(repository, revoked.proxy), fixedConfiguration);
});

test('L10 repository requires two callable own data methods on a plain object', BOUNDED, () => {
  const {repository} = syntheticRepository();
  for (const value of [undefined, null, false, 1, 'repository', [], () => {}, new Date(), {}]) {
    assert.throws(() => createAuthSessionIssuer(value, configuration()), fixedConfiguration);
  }
  for (const key of ['findCredentialByUserId', 'appendIfCredentialMatches']) {
    const absent = {...repository};
    delete absent[key];
    assert.throws(() => createAuthSessionIssuer(absent, configuration()), fixedConfiguration);
    for (const value of [undefined, null, true, 1, {}, 'method']) {
      assert.throws(() => createAuthSessionIssuer({...repository, [key]: value}, configuration()), fixedConfiguration);
    }
  }
});

test('L11 repository accessors and inherited methods never execute', BOUNDED, () => {
  const {repository} = syntheticRepository();
  let gets = 0;
  for (const key of ['findCredentialByUserId', 'appendIfCredentialMatches']) {
    const value = {...repository};
    Object.defineProperty(value, key, {get() {gets++; throw new Error('Synthetic dependency getter.');}});
    assert.throws(() => createAuthSessionIssuer(value, configuration()), fixedConfiguration);
  }
  assert.throws(() => createAuthSessionIssuer(Object.create(repository), configuration()), fixedConfiguration);
  assert.equal(gets, 0);
});

test('L12 repository reflection failures are fixed construction errors', BOUNDED, () => {
  const {repository} = syntheticRepository();
  const marker = new Error('Synthetic repository trap.');
  for (const handler of [
    {getPrototypeOf() {throw marker;}},
    {getOwnPropertyDescriptor() {throw marker;}}
  ]) {
    assert.throws(() => createAuthSessionIssuer(new Proxy(repository, handler), configuration()), fixedConfiguration);
  }
  const revoked = Proxy.revocable(repository, {});
  revoked.revoke();
  assert.throws(() => createAuthSessionIssuer(revoked.proxy, configuration()), fixedConfiguration);
});

test('L13 a supplied epoch clock must be callable and construction never invokes it', BOUNDED, () => {
  const {repository} = syntheticRepository();
  for (const clock of [null, false, 0, 'clock', {}, []]) {
    assert.throws(() => createAuthSessionIssuer(repository, configuration(), clock), fixedConfiguration);
  }
  const marker = new Error('Synthetic epoch clock.');
  assert.equal(typeof createAuthSessionIssuer(repository, configuration(), () => {throw marker;}).issue, 'function');
});

test('L14 construction is inert and returns exactly one frozen issue capability', BOUNDED, async () => {
  const {repository, state} = syntheticRepository();
  let admissionReads = 0, epochReads = 0;
  const marker = new Error('Synthetic first lookup.');
  repository.findCredentialByUserId = () => {state.reads++; throw marker;};
  const issuer = createAuthSessionIssuer(repository, configuration({admission: policy({maxAttempts: 1, clock: () => {admissionReads++; return 0;}})}), () => {epochReads++; return NOW;});
  assert.equal(state.reads, 0);
  assert.equal(state.writes.length, 0);
  assert.equal(admissionReads, 0);
  assert.equal(epochReads, 0);
  assert.deepEqual(Reflect.ownKeys(issuer), ['issue']);
  assert(Object.isFrozen(issuer));
  assert.throws(() => {issuer.issue = () => {};}, TypeError);
  await sameFailure(issuer.issue(USER, PASSWORD), marker);
  await assert.rejects(issuer.issue(USER, PASSWORD), limited);
  assert.equal(state.reads, 1);
  assert.equal(admissionReads, 2);
  assert.equal(epochReads, 0);
});

// Finite composition with the real default crypto path, never an injected verify.
test('L15 real hash and core issue persist only digest records and return a frozen canonical session', BOUNDED, async () => {
  const f = syntheticRepository(await encodedPassword());
  const issuer = createAuthSessionIssuer(f.repository, configuration(), () => NOW);
  const result = await issuer.issue(USER, PASSWORD);
  assert.equal(f.state.reads, 1);
  assert.equal(f.state.writes.length, 1);
  sessionShape(result, f.state.writes[0]);
});

test('L16 null-prototype non-enumerable methods keep their original receiver and skip unrelated getters', BOUNDED, async () => {
  const f = syntheticRepository(await encodedPassword());
  const receiver = Object.create(null);
  let gets = 0;
  Object.defineProperties(receiver, {
    findCredentialByUserId: {value: function (id) {assert.strictEqual(this, receiver); return f.repository.findCredentialByUserId(id);}},
    appendIfCredentialMatches: {value: function (record, hash) {assert.strictEqual(this, receiver); return f.repository.appendIfCredentialMatches(record, hash);}},
    unrelated: {get() {gets++; throw new Error('Synthetic unused getter.');}}
  });
  const admission = Object.assign(Object.create(null), policy());
  const result = await createAuthSessionIssuer(receiver, configuration({admission}), () => NOW).issue(USER, PASSWORD);
  sessionShape(result, f.state.writes[0]);
  assert.equal(gets, 0);
});

test('L17 method identities and receivers are captured before source replacement and across calls', BOUNDED, async () => {
  const f = syntheticRepository(await encodedPassword());
  const receiver = {};
  let methodPropertyReads = 0;
  function find(id) {assert.strictEqual(this, receiver); return f.repository.findCredentialByUserId(id);}
  function append(record, hash) {assert.strictEqual(this, receiver); return f.repository.appendIfCredentialMatches(record, hash);}
  for (const method of [find, append]) {
    Object.defineProperty(method, 'call', {get() {methodPropertyReads++; throw new Error('Synthetic method property.');}});
  }
  Object.assign(receiver, {findCredentialByUserId: find, appendIfCredentialMatches: append});
  const issuer = createAuthSessionIssuer(receiver, configuration(), () => NOW);
  for (const key of ['findCredentialByUserId', 'appendIfCredentialMatches']) {
    Object.defineProperty(receiver, key, {get() {throw new Error('Synthetic changed dependency.');}, configurable: true});
  }
  const first = await issuer.issue(USER, PASSWORD);
  Object.setPrototypeOf(receiver, {changed: true});
  const second = await issuer.issue(USER, PASSWORD);
  sessionShape(first, f.state.writes[0]);
  sessionShape(second, f.state.writes[1]);
  assert.equal(methodPropertyReads, 0);
});

test('L18 lifetime, admission budgets and both supplied clock references survive source mutation', BOUNDED, async () => {
  const f = syntheticRepository(await encodedPassword());
  let epochReads = 0;
  let epoch = () => {epochReads++; return NOW;};
  const admission = policy({maxAttempts: 1});
  const settings = configuration({admission});
  const issuer = createAuthSessionIssuer(f.repository, settings, epoch);
  settings.lifetimeMs = 1;
  settings.admission = policy({maxAttempts: 100});
  for (const key of Object.keys(admission)) {
    Object.defineProperty(admission, key, {get() {throw new Error('Synthetic changed policy.');}});
  }
  epoch = () => {throw new Error('Synthetic replaced epoch variable.');};
  const result = await issuer.issue(USER, PASSWORD);
  sessionShape(result, f.state.writes[0]);
  await assert.rejects(issuer.issue(USER, PASSWORD), limited);
  assert.equal(epochReads, 2);
  assert.equal(f.state.reads, 1);
});

test('L19 core input validation remains inside admission and invalid calls consume shared attempts', BOUNDED, async () => {
  const f = syntheticRepository();
  const issuer = createAuthSessionIssuer(f.repository, configuration({admission: policy({maxAttempts: 2})}), () => NOW);
  await assert.rejects(issuer.issue('invalid user id', PASSWORD), domain('INPUT_INVALID'));
  await assert.rejects(issuer.issue(USER, null), domain('INPUT_INVALID'));
  await assert.rejects(issuer.issue(USER, PASSWORD), limited);
  assert.equal(f.state.reads, 0);
  assert.equal(f.state.writes.length, 0);
});

test('L20 completed issues share one attempt window rather than creating a gate per request', BOUNDED, async () => {
  const f = syntheticRepository(await encodedPassword());
  const issuer = createAuthSessionIssuer(f.repository, configuration({admission: policy({maxAttempts: 2})}), () => NOW);
  const first = await issuer.issue(USER, PASSWORD);
  const second = await issuer.issue(USER, PASSWORD);
  assert(first.token !== second.token);
  assert(first.sessionId !== second.sessionId);
  await assert.rejects(issuer.issue(USER, PASSWORD), limited);
  assert.equal(f.state.reads, 2);
  assert.equal(f.state.writes.length, 2);
});

test('L21 missing, disabled and wrong-password accounts retain real-core unified authentication failure', BOUNDED, async () => {
  const encoded = await encodedPassword();
  const f = syntheticRepository(encoded);
  let epochReads = 0;
  const issuer = createAuthSessionIssuer(f.repository, configuration(), () => {epochReads++; return NOW;});
  f.state.credential = null;
  await assert.rejects(issuer.issue(USER, PASSWORD), auth);
  f.state.credential = {id: USER, passwordHash: encoded, disabledAt: NOW};
  await assert.rejects(issuer.issue(USER, PASSWORD), auth);
  f.state.credential = {id: USER, passwordHash: encoded, disabledAt: null};
  await assert.rejects(issuer.issue(USER, PASSWORD + 'x'), auth);
  assert.equal(f.state.reads, 3);
  assert.equal(f.state.writes.length, 0);
  assert.equal(epochReads, 0);
});

test('L22 actual verification preserves whitespace, decomposed Unicode and lone-surrogate distinctions', BOUNDED, async () => {
  const f = syntheticRepository(await encodedPassword());
  const issuer = createAuthSessionIssuer(f.repository, configuration(), () => NOW);
  for (const changed of [PASSWORD.trim(), PASSWORD.normalize('NFC'), PASSWORD.replace('\ud800', '\ufffd')]) {
    assert(changed !== PASSWORD);
    await assert.rejects(issuer.issue(USER, changed), auth);
  }
  const result = await issuer.issue(USER, PASSWORD);
  sessionShape(result, f.state.writes[0]);
  assert.equal(f.state.writes.length, 1);
});

test('L23 credential change at conditional write retains unified failure and consumes its attempt', BOUNDED, async () => {
  const f = syntheticRepository(await encodedPassword());
  let appends = 0;
  f.repository.appendIfCredentialMatches = async (record, hash) => {
    appends++;
    assert(hash === f.state.credential.passwordHash);
    assert.equal(typeof record.tokenDigest, 'string');
    return false;
  };
  const issuer = createAuthSessionIssuer(f.repository, configuration({admission: policy({maxAttempts: 1})}), () => NOW);
  await assert.rejects(issuer.issue(USER, PASSWORD), auth);
  await assert.rejects(issuer.issue(USER, PASSWORD), limited);
  assert.equal(appends, 1);
  assert.equal(f.state.reads, 1);
});

test('L24 epoch clock stays fresh after async lookup and is sampled again after conditional append', BOUNDED, async t => {
  const f = syntheticRepository(await encodedPassword());
  const lookup = deferred(t), appended = deferred(t), finish = deferred(t);
  let at = NOW, epochReads = 0;
  const originalFind = f.repository.findCredentialByUserId;
  const originalAppend = f.repository.appendIfCredentialMatches;
  f.repository.findCredentialByUserId = async id => {await lookup.promise; return originalFind(id);};
  f.repository.appendIfCredentialMatches = async (record, hash) => {
    const accepted = await originalAppend(record, hash);
    appended.resolve();
    await finish.promise;
    return accepted;
  };
  const issuer = createAuthSessionIssuer(f.repository, configuration(), () => {epochReads++; return at;});
  const pending = outcome(issuer.issue(USER, PASSWORD));
  try {
    assert.equal(epochReads, 0);
    at = NOW + 100;
    lookup.resolve();
    await reached(appended, pending);
    assert.equal(epochReads, 1);
    assert.equal(f.state.writes[0].createdAt, NOW + 100);
    at = NOW + 200;
    finish.resolve();
    const settled = await pending;
    assert.equal(settled.ok, true);
    sessionShape(settled.value, f.state.writes[0], NOW + 100);
    assert.equal(epochReads, 2);
  } finally {
    lookup.resolve(); finish.resolve();
    await pending;
  }
});

test('L25 expiry reached after append remains an authentication failure with no returned token', BOUNDED, async () => {
  const f = syntheticRepository(await encodedPassword());
  let at = NOW;
  const originalAppend = f.repository.appendIfCredentialMatches;
  f.repository.appendIfCredentialMatches = async (record, hash) => {
    const accepted = await originalAppend(record, hash);
    at = NOW + LIFETIME;
    return accepted;
  };
  const issuer = createAuthSessionIssuer(f.repository, configuration(), () => at);
  await assert.rejects(issuer.issue(USER, PASSWORD), auth);
  assert.equal(f.state.writes.length, 1);
});

// Shared active capacity, fixed windows and unchanged runtime error identities.
test('L26 active issue rejects concurrent work before lookup, does not queue and releases capacity', BOUNDED, async t => {
  const f = syntheticRepository(await encodedPassword());
  const entered = deferred(t), release = deferred(t);
  const originalFind = f.repository.findCredentialByUserId;
  let entries = 0;
  f.repository.findCredentialByUserId = async id => {
    entries++;
    if (entries === 1) {entered.resolve(); await release.promise;}
    return originalFind(id);
  };
  const issuer = createAuthSessionIssuer(f.repository, configuration({admission: policy({maxConcurrent: 1, maxAttempts: 2})}), () => NOW);
  const pending = outcome(issuer.issue(USER, PASSWORD));
  try {
    await reached(entered, pending);
    await assert.rejects(issuer.issue(USER, PASSWORD), limited);
    assert.equal(entries, 1);
    assert.equal(f.state.writes.length, 0);
    release.resolve();
    const first = await pending;
    assert.equal(first.ok, true);
    assert.equal(entries, 1);
    const second = await issuer.issue(USER, PASSWORD);
    sessionShape(second, f.state.writes[1]);
    assert.equal(entries, 2);
    await assert.rejects(issuer.issue(USER, PASSWORD), limited);
  } finally {
    release.resolve();
    await pending;
  }
});

test('L27 crossing a window resets attempts while old active work still holds capacity', BOUNDED, async t => {
  const f = syntheticRepository();
  const entered = deferred(t), release = deferred(t);
  const marker = new Error('Synthetic delayed lookup.');
  let at = 0;
  f.repository.findCredentialByUserId = async () => {
    f.state.reads++;
    if (f.state.reads === 1) {entered.resolve(); await release.promise;}
    throw marker;
  };
  const issuer = createAuthSessionIssuer(f.repository, configuration({admission: policy({maxConcurrent: 1, maxAttempts: 1, clock: () => at})}), () => NOW);
  const pending = outcome(issuer.issue(USER, PASSWORD));
  try {
    await reached(entered, pending);
    at = 10;
    await assert.rejects(issuer.issue(USER, PASSWORD), limited);
    assert.equal(f.state.reads, 1);
    release.resolve();
    const first = await pending;
    assert.equal(first.ok, false);
    assert.strictEqual(first.reason, marker);
    await sameFailure(issuer.issue(USER, PASSWORD), marker);
    await assert.rejects(issuer.issue(USER, PASSWORD), limited);
    assert.equal(f.state.reads, 2);
  } finally {
    release.resolve();
    await pending;
  }
});

test('L28 failures release active capacity but consume their shared window budget', BOUNDED, async () => {
  const f = syntheticRepository();
  let at = 0;
  const marker = new Error('Synthetic failed lookup.');
  f.repository.findCredentialByUserId = () => {f.state.reads++; throw marker;};
  const issuer = createAuthSessionIssuer(f.repository, configuration({admission: policy({maxConcurrent: 1, maxAttempts: 2, clock: () => at})}), () => NOW);
  await sameFailure(issuer.issue(USER, PASSWORD), marker);
  await sameFailure(issuer.issue(USER, PASSWORD), marker);
  await assert.rejects(issuer.issue(USER, PASSWORD), limited);
  assert.equal(f.state.reads, 2);
  at = 10;
  await sameFailure(issuer.issue(USER, PASSWORD), marker);
  assert.equal(f.state.reads, 3);
});

test('L29 sync and async lookup errors retain exact identities, including runtime TypeError and primitive reasons', BOUNDED, async () => {
  for (const reason of [new TypeError('Synthetic runtime lookup.'), new DomainError('INPUT_INVALID'), undefined, null, 0]) {
    for (const asynchronous of [false, true]) {
      const f = syntheticRepository();
      const fail = () => {f.state.reads++; if (asynchronous) return Promise.reject(reason); throw reason;};
      f.repository.findCredentialByUserId = fail;
      const issuer = createAuthSessionIssuer(f.repository, configuration(), () => NOW);
      await sameFailure(issuer.issue(USER, PASSWORD), reason);
      assert.equal(f.state.reads, 1);
      assert.equal(f.state.writes.length, 0);
    }
  }
});

test('L30 append and both epoch-clock error sites retain identity without retry or configuration relabeling', BOUNDED, async () => {
  const encoded = await encodedPassword();
  for (const site of ['append', 'initial-clock', 'completed-clock']) {
    const f = syntheticRepository(encoded);
    const marker = new TypeError('Synthetic runtime ' + site + '.');
    let epochReads = 0, appendCalls = 0;
    const originalAppend = f.repository.appendIfCredentialMatches;
    f.repository.appendIfCredentialMatches = (record, hash) => {
      appendCalls++;
      if (site === 'append') throw marker;
      return originalAppend(record, hash);
    };
    const issuer = createAuthSessionIssuer(f.repository, configuration(), () => {
      epochReads++;
      if ((site === 'initial-clock' && epochReads === 1) || (site === 'completed-clock' && epochReads === 2)) throw marker;
      return NOW;
    });
    await sameFailure(issuer.issue(USER, PASSWORD), marker);
    assert.equal(f.state.reads, 1);
    assert.equal(appendCalls, site === 'initial-clock' ? 0 : 1);
    assert.equal(epochReads, site === 'completed-clock' ? 2 : 1);
  }
});

test('L31 admission-clock runtime errors and invalid samples remain gate errors before repository access', BOUNDED, async () => {
  const f = syntheticRepository();
  const marker = new TypeError('Synthetic runtime admission clock.');
  const throws = createAuthSessionIssuer(f.repository, configuration({admission: policy({clock: () => {throw marker;}})}), () => NOW);
  await sameFailure(throws.issue(USER, PASSWORD), marker);
  const invalid = createAuthSessionIssuer(f.repository, configuration({admission: policy({clock: () => -1})}), () => NOW);
  await assert.rejects(invalid.issue(USER, PASSWORD), internal);
  assert.equal(f.state.reads, 0);
  assert.equal(f.state.writes.length, 0);
});
