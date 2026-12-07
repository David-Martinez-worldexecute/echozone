import test from 'node:test';
import assert from 'node:assert/strict';
import {createAuthAdmissionGate} from '../src/modules/auth/admission.ts';
import {DomainError} from '../src/core/errors.ts';

// Independent contract cases. The author does not run this file.
// Every registration has a node:test timeout; no sleeps or fixture timers are used.
// Finite injected clocks and deferred promises are not a real load/stress test.
const BOUNDED = Object.freeze({timeout: 2000});
const MAX = Number.MAX_SAFE_INTEGER;
const BUDGETS = ['maxConcurrent', 'maxAttempts', 'windowMs'];
function policy(overrides = {}) {
  return {maxConcurrent: 2, maxAttempts: 4, windowMs: 10, clock: () => 0, ...overrides};
}
function gate(overrides = {}) {return createAuthAdmissionGate(policy(overrides));}
function deferred(t) {
  let resolve, reject;
  const promise = new Promise((yes, no) => {resolve = yes; reject = no;});
  if (t) t.after(() => {resolve(undefined);});
  return {promise, resolve, reject};
}
async function outcome(promise) {
  try {return {ok: true, value: await promise};}
  catch (reason) {return {ok: false, reason};}
}
function fixed(code, status, message) {
  return error => {
    assert(error instanceof DomainError);
    assert.equal(error.name, 'DomainError');
    assert.equal(error.code, code);
    assert.equal(error.status, status);
    assert.equal(error.message, message);
    return true;
  };
}
const limited = fixed('AUTH_RATE_LIMITED', 429, '认证请求暂时繁忙，请稍后再试。');
const internal = fixed('INTERNAL_ERROR', 500, '服务暂时未完成请求。');
async function sameFailure(promise, reason) {
  const result = await outcome(promise);
  assert.equal(result.ok, false);
  assert.strictEqual(result.reason, reason);
}
function invalidBudget(value) {
  for (const key of BUDGETS) assert.throws(() => createAuthAdmissionGate(policy({[key]: value})), TypeError, key);
}

// P: strict own-data policy and capture at construction.
test('P01 returned gate has exactly one frozen callable run entry', BOUNDED, () => {
  const subject = gate();
  assert.deepEqual(Reflect.ownKeys(subject), ['run']);
  assert.equal(typeof subject.run, 'function');
  assert.equal(Object.isFrozen(subject), true);
  assert.throws(() => {subject.run = () => {};}, TypeError);
  assert.throws(() => {delete subject.run;}, TypeError);
  assert.throws(() => {Object.defineProperty(subject, 'extra', {value: 1});}, TypeError);
});

test('P02 ordinary and frozen ordinary policies are accepted', BOUNDED, async () => {
  for (const value of [policy(), Object.freeze(policy())]) {
    assert.equal(await createAuthAdmissionGate(value).run(() => 7), 7);
  }
});

test('P03 null-prototype own-data policy is accepted', BOUNDED, async () => {
  const value = Object.assign(Object.create(null), policy());
  assert.equal(await createAuthAdmissionGate(value).run(() => 'null-proto'), 'null-proto');
});

test('P04 non-enumerable own-data budget and clock descriptors are accepted', BOUNDED, async () => {
  const value = {};
  for (const [key, entry] of Object.entries(policy())) Object.defineProperty(value, key, {value: entry});
  assert.equal(await createAuthAdmissionGate(value).run(() => 1), 1);
});

test('P05 all three positive safe-integer upper endpoints are accepted', BOUNDED, async () => {
  const subject = gate({maxConcurrent: MAX, maxAttempts: MAX, windowMs: MAX});
  assert.deepEqual(await Promise.all([subject.run(() => 1), subject.run(() => 2), subject.run(() => 3)]), [1, 2, 3]);
});

test('P06 no policy, null, primitives, and functions fail construction', BOUNDED, () => {
  assert.throws(() => createAuthAdmissionGate(), TypeError);
  for (const value of [undefined, null, false, true, 0, 1, 'policy', 1n, Symbol('policy'), () => policy()]) {
    assert.throws(() => createAuthAdmissionGate(value), TypeError);
  }
});

test('P07 arrays, built-in objects, and class instances fail construction', BOUNDED, () => {
  class Options {constructor() {Object.assign(this, policy());}}
  for (const value of [[], Object.assign([], policy()), new Date(0), /policy/, new Map(), new Set(), new Uint8Array(2), new Options()]) {
    assert.throws(() => createAuthAdmissionGate(value), TypeError);
  }
});

test('P08 a custom prototype and inherited required values are rejected', BOUNDED, () => {
  for (const value of [Object.create(policy()), Object.assign(Object.create({}), policy())]) {
    assert.throws(() => createAuthAdmissionGate(value), TypeError);
  }
});

test('P09 each required field must be present as an own property', BOUNDED, () => {
  for (const key of BUDGETS) {
    const value = policy();
    delete value[key];
    assert.throws(() => createAuthAdmissionGate(value), TypeError, key);
  }
});

test('P10 zero and negative zero fail every budget', BOUNDED, () => {
  invalidBudget(0); invalidBudget(-0);
});

test('P11 negative and fractional numbers fail every budget', BOUNDED, () => {
  for (const value of [-1, -MAX, 0.5, 1.5, Number.MIN_VALUE]) invalidBudget(value);
});

test('P12 NaN, infinities, and unsafe integers fail every budget', BOUNDED, () => {
  for (const value of [NaN, Infinity, -Infinity, MAX + 1, -(MAX + 1)]) invalidBudget(value);
});

test('P13 numeric strings, booleans, bigints, symbols, null, and undefined are not budgets', BOUNDED, () => {
  for (const value of ['1', '', true, false, 1n, Symbol('one'), null, undefined]) invalidBudget(value);
});

test('P14 budget objects are rejected without coercion or invoking valueOf', BOUNDED, () => {
  let coercions = 0;
  const value = {valueOf() {coercions += 1; throw new Error('coercion must stay dormant');}};
  invalidBudget(value); invalidBudget(new Number(1)); invalidBudget({});
  assert.equal(coercions, 0);
});

test('P15 enumerable and non-enumerable extra keys are rejected', BOUNDED, () => {
  for (const key of ['extra', 'identity', 'token', 'maxconcurrent', 'constructor', '__proto__', 'toJSON']) {
    for (const enumerable of [true, false]) {
      const value = policy();
      Object.defineProperty(value, key, {value: 1, enumerable});
      assert.throws(() => createAuthAdmissionGate(value), TypeError, key);
    }
  }
});

test('P16 enumerable and non-enumerable symbol keys are rejected', BOUNDED, () => {
  for (const enumerable of [true, false]) {
    const value = policy();
    Object.defineProperty(value, Symbol('extra'), {value: 1, enumerable});
    assert.throws(() => createAuthAdmissionGate(value), TypeError);
  }
});

test('P17 budget getters are rejected without executing any getter', BOUNDED, () => {
  let reads = 0;
  for (const key of BUDGETS) {
    const value = policy();
    Object.defineProperty(value, key, {get() {reads += 1; throw new Error('getter must stay dormant');}});
    assert.throws(() => createAuthAdmissionGate(value), TypeError, key);
  }
  assert.equal(reads, 0);
});

test('P18 clock and extra-key accessors are rejected without executing them', BOUNDED, () => {
  let reads = 0;
  for (const key of ['clock', 'extra']) {
    const value = policy();
    Object.defineProperty(value, key, {get() {reads += 1; throw new Error('getter must stay dormant');}});
    assert.throws(() => createAuthAdmissionGate(value), TypeError, key);
  }
  assert.equal(reads, 0);
});

test('P19 setter-only descriptors fail every allowed field', BOUNDED, () => {
  let writes = 0;
  for (const key of [...BUDGETS, 'clock']) {
    const value = policy();
    Object.defineProperty(value, key, {set() {writes += 1;}});
    assert.throws(() => createAuthAdmissionGate(value), TypeError, key);
  }
  assert.equal(writes, 0);
});

test('P20 an explicitly present non-function clock is rejected', BOUNDED, () => {
  for (const value of [undefined, null, false, 0, 'clock', 1n, Symbol('clock'), {}, []]) {
    assert.throws(() => createAuthAdmissionGate(policy({clock: value})), TypeError);
  }
});

test('P21 revoked policy proxy produces a construction TypeError', BOUNDED, () => {
  const {proxy, revoke} = Proxy.revocable(policy(), {});
  revoke();
  assert.throws(() => createAuthAdmissionGate(proxy), TypeError);
});

test('P22 throwing policy reflection traps are contained as TypeError', BOUNDED, () => {
  for (const trap of ['getPrototypeOf', 'ownKeys', 'getOwnPropertyDescriptor']) {
    const sentinel = new Error(`policy trap ${trap}`);
    const value = new Proxy(policy(), {[trap]() {throw sentinel;}});
    assert.throws(() => createAuthAdmissionGate(value), error => {
      assert(error instanceof TypeError);
      assert.notStrictEqual(error, sentinel);
      return true;
    });
  }
});

test('P23 construction never invokes the supplied clock', BOUNDED, () => {
  let calls = 0;
  const subject = gate({clock() {calls += 1; throw new Error('runtime only');}});
  assert.equal(calls, 0);
  assert.equal(Object.isFrozen(subject), true);
});

test('P24 captured budgets and clock survive later policy mutation and accessors', BOUNDED, async t => {
  let at = 0, clockCalls = 0;
  const original = policy({maxConcurrent: 1, maxAttempts: 2, clock: () => {clockCalls += 1; return at;}});
  const subject = createAuthAdmissionGate(original);
  for (const key of [...BUDGETS, 'clock']) {
    Object.defineProperty(original, key, {get() {throw new Error(`late ${key} read`);}});
  }
  Object.defineProperty(original, Symbol('late'), {value: 1});
  const hold = deferred(t);
  const first = subject.run(() => hold.promise);
  await assert.rejects(subject.run(() => assert.fail('full callback')), limited);
  hold.resolve('first');
  assert.equal(await first, 'first');
  assert.equal(await subject.run(() => 'second'), 'second');
  await assert.rejects(subject.run(() => assert.fail('exhausted callback')), limited);
  at = 10;
  assert.equal(await subject.run(() => 'new-window'), 'new-window');
  assert.equal(clockCalls, 5);
});

test('P25 rewriting plain original policy values does not change captured limits', BOUNDED, async () => {
  let at = 0;
  const original = policy({maxConcurrent: 1, maxAttempts: 1, windowMs: 10, clock: () => at});
  const subject = createAuthAdmissionGate(original);
  Object.assign(original, {maxConcurrent: MAX, maxAttempts: MAX, windowMs: 1, clock: () => MAX});
  assert.equal(await subject.run(() => 1), 1);
  at = 1;
  await assert.rejects(subject.run(() => assert.fail('captured window')), limited);
  at = 10;
  assert.equal(await subject.run(() => 2), 2);
});

// C: clock validation, observation order, monotonicity, and clock reentry.
test('C01 absent clock uses the default clock and returns an actual Promise', BOUNDED, async () => {
  const subject = createAuthAdmissionGate({maxConcurrent: 1, maxAttempts: MAX, windowMs: MAX});
  const pending = subject.run(() => 'default-clock');
  assert(pending instanceof Promise);
  assert.equal(await pending, 'default-clock');
});

test('C02 zero, negative zero, and maximum safe clock observations are valid', BOUNDED, async () => {
  for (const at of [0, -0, 1, MAX]) assert.equal(await gate({clock: () => at}).run(() => at), at);
});

test('C03 invalid clock numbers produce fixed INTERNAL_ERROR without work', BOUNDED, async () => {
  for (const at of [-1, -MAX, 0.5, NaN, Infinity, -Infinity, MAX + 1]) {
    let calls = 0;
    await assert.rejects(gate({clock: () => at}).run(() => {calls += 1;}), internal);
    assert.equal(calls, 0);
  }
});

test('C04 non-numeric clock values are not coerced', BOUNDED, async () => {
  let coercions = 0;
  const hostile = {valueOf() {coercions += 1; return 0;}};
  for (const at of [undefined, null, false, true, '0', 0n, Symbol('time'), {}, [], new Number(0), hostile]) {
    let calls = 0;
    await assert.rejects(gate({clock: () => at}).run(() => {calls += 1;}), internal);
    assert.equal(calls, 0);
  }
  assert.equal(coercions, 0);
});

test('C05 Promise and thenable clock values fail without assimilating thenables', BOUNDED, async () => {
  let thenCalls = 0;
  const thenable = {then(resolve) {thenCalls += 1; resolve(0);}};
  for (const at of [Promise.resolve(0), thenable]) {
    await assert.rejects(gate({clock: () => at}).run(() => assert.fail('invalid clock callback')), internal);
  }
  assert.equal(thenCalls, 0);
});

test('C06 a throwing clock preserves Error and non-Error reason identity', BOUNDED, async () => {
  for (const reason of [new Error('clock sentinel'), Object.freeze({source: 'clock'}), 'clock', 0, null, undefined, Symbol('clock')]) {
    let calls = 0;
    await sameFailure(gate({clock() {throw reason;}}).run(() => {calls += 1;}), reason);
    assert.equal(calls, 0);
  }
});

test('C07 invalid work is rejected before any clock call or coercion', BOUNDED, async () => {
  let reads = 0, coercions = 0;
  const subject = gate({maxAttempts: 1, clock() {reads += 1; return 0;}});
  const hostile = {valueOf() {coercions += 1; return () => 1;}};
  for (const work of [undefined, null, false, 0, 'work', 1n, Symbol('work'), {}, [], Promise.resolve(1), {then() {}}, hostile]) {
    const pending = subject.run(work);
    assert(pending instanceof Promise);
    await assert.rejects(pending, internal);
  }
  assert.equal(reads, 0); assert.equal(coercions, 0);
  assert.equal(await subject.run(() => 1), 1);
  assert.equal(reads, 1);
});

test('C08 invalid work takes precedence over both occupied capacity and a throwing clock', BOUNDED, async t => {
  let reads = 0, shouldThrow = false;
  const subject = gate({maxConcurrent: 1, clock() {reads += 1; if (shouldThrow) throw new Error('not read'); return 0;}});
  const hold = deferred(t);
  const active = subject.run(() => hold.promise);
  shouldThrow = true;
  await assert.rejects(subject.run(null), internal);
  assert.equal(reads, 1);
  hold.resolve('done');
  assert.equal(await active, 'done');
});

test('C09 invalid initial clock values spend no budget and establish no window', BOUNDED, async () => {
  let at = -1;
  const subject = gate({maxConcurrent: 1, maxAttempts: 1, windowMs: 10, clock: () => at});
  await assert.rejects(subject.run(() => assert.fail('invalid initial clock')), internal);
  at = 100;
  assert.equal(await subject.run(() => 1), 1);
  at = 109;
  await assert.rejects(subject.run(() => assert.fail('first window is anchored at 100')), limited);
  at = 110;
  assert.equal(await subject.run(() => 2), 2);
});

test('C10 a throwing clock releases the read guard and consumes no admission', BOUNDED, async () => {
  const sentinel = new Error('clock once');
  let bad = true;
  const subject = gate({maxAttempts: 1, clock() {if (bad) throw sentinel; return 0;}});
  await sameFailure(subject.run(() => assert.fail('throwing clock')), sentinel);
  bad = false;
  assert.equal(await subject.run(() => 'after-clock-throw'), 'after-clock-throw');
});

test('C11 invalid clock returns do not advance a previous valid observation or spend attempts', BOUNDED, async () => {
  let at = 5;
  const subject = gate({maxAttempts: 2, clock: () => at});
  assert.equal(await subject.run(() => 1), 1);
  at = 100.5;
  await assert.rejects(subject.run(() => assert.fail('fractional clock')), internal);
  at = 6;
  assert.equal(await subject.run(() => 2), 2);
  at = 14;
  await assert.rejects(subject.run(() => assert.fail('same original window')), limited);
  at = 15;
  assert.equal(await subject.run(() => 3), 3);
});

test('C12 backwards clock is INTERNAL_ERROR; equal observations remain valid', BOUNDED, async () => {
  let at = 100;
  const subject = gate({maxAttempts: 2, clock: () => at});
  assert.equal(await subject.run(() => 1), 1);
  at = 99;
  await assert.rejects(subject.run(() => assert.fail('backwards clock')), internal);
  at = 100;
  assert.equal(await subject.run(() => 2), 2);
  await assert.rejects(subject.run(() => assert.fail('two attempts only')), limited);
});

test('C13 valid capacity-denied observations still constrain subsequent clock monotonicity', BOUNDED, async t => {
  let at = 0;
  const subject = gate({maxConcurrent: 1, maxAttempts: 2, clock: () => at});
  const hold = deferred(t);
  const active = subject.run(() => hold.promise);
  at = 5;
  await assert.rejects(subject.run(() => assert.fail('full')), limited);
  at = 4;
  await assert.rejects(subject.run(() => assert.fail('backwards even while full')), internal);
  hold.resolve('first');
  assert.equal(await active, 'first');
  at = 5;
  assert.equal(await subject.run(() => 'second'), 'second');
});

test('C14 clock validation occurs even after the attempt budget is exhausted', BOUNDED, async () => {
  let at = 0;
  const subject = gate({maxAttempts: 1, clock: () => at});
  await subject.run(() => 1);
  at = -1;
  await assert.rejects(subject.run(() => assert.fail('clock before exhausted budget')), internal);
  at = 1;
  await assert.rejects(subject.run(() => assert.fail('still exhausted')), limited);
  at = 10;
  assert.equal(await subject.run(() => 2), 2);
});

test('C15 clock is read once for each valid-work call including a denied call', BOUNDED, async () => {
  let reads = 0;
  const subject = gate({maxAttempts: 1, clock: () => {reads += 1; return 0;}});
  assert.equal(reads, 0);
  await subject.run(() => 1);
  await assert.rejects(subject.run(() => assert.fail('spent')), limited);
  await assert.rejects(subject.run(undefined), internal);
  assert.equal(reads, 2);
});

test('C16 clock callback reentry rejects the inner run without recursion or attempt consumption', BOUNDED, async () => {
  let subject, inner, reads = 0, nestedCalls = 0;
  subject = gate({maxAttempts: 1, clock() {
    reads += 1;
    inner = outcome(subject.run(() => {nestedCalls += 1;}));
    return 0;
  }});
  assert.equal(await subject.run(() => 'outer'), 'outer');
  const rejected = await inner;
  assert.equal(rejected.ok, false); internal(rejected.reason);
  assert.equal(reads, 1); assert.equal(nestedCalls, 0);
});

test('C17 clock reentry followed by a clock throw preserves both errors independently', BOUNDED, async () => {
  const sentinel = new Error('outer clock throw');
  let subject, inner, bad = true;
  subject = gate({maxAttempts: 1, clock() {
    if (bad) {inner = outcome(subject.run(() => assert.fail('nested work'))); throw sentinel;}
    return 0;
  }});
  await sameFailure(subject.run(() => assert.fail('outer work')), sentinel);
  const rejected = await inner;
  assert.equal(rejected.ok, false); internal(rejected.reason);
  bad = false;
  assert.equal(await subject.run(() => 'available'), 'available');
});

test('C18 returning the reentrant inner Promise from a clock fails as a bad clock return', BOUNDED, async () => {
  let subject, inner, reads = 0;
  subject = gate({clock() {
    reads += 1;
    const pending = subject.run(() => assert.fail('nested callback'));
    inner = outcome(pending);
    return pending;
  }});
  await assert.rejects(subject.run(() => assert.fail('outer callback')), internal);
  const rejected = await inner;
  assert.equal(rejected.ok, false); internal(rejected.reason);
  assert.equal(reads, 1);
});

test('C19 clock read guards belong to individual gates', BOUNDED, async () => {
  const other = gate({maxConcurrent: 1, maxAttempts: 1});
  let nested;
  const subject = gate({clock() {nested = other.run(() => 'other gate'); return 0;}});
  assert.equal(await subject.run(() => 'this gate'), 'this gate');
  assert.equal(await nested, 'other gate');
});

// B: bounded admissions, exact windows, old active work, and independent gates.
test('B01 one concurrent work item is allowed at the lower budget boundary', BOUNDED, async t => {
  const subject = gate({maxConcurrent: 1});
  const hold = deferred(t);
  let calls = 0;
  const first = subject.run(() => {calls += 1; return hold.promise;});
  await assert.rejects(subject.run(() => {calls += 1;}), limited);
  assert.equal(calls, 1);
  hold.resolve(1);
  assert.equal(await first, 1);
  assert.equal(await subject.run(() => 2), 2);
});

test('B02 a synchronous return occupies capacity until its returned Promise settles', BOUNDED, async () => {
  const subject = gate({maxConcurrent: 1});
  const first = subject.run(() => 1);
  const second = outcome(subject.run(() => assert.fail('first is still active')));
  assert.equal(await first, 1);
  const rejected = await second;
  assert.equal(rejected.ok, false); limited(rejected.reason);
  assert.equal(await subject.run(() => 2), 2);
});

test('B03 attempt budget lower boundary admits once and does not queue rejected work', BOUNDED, async () => {
  let at = 0, calls = 0;
  const subject = gate({maxAttempts: 1, clock: () => at});
  assert.equal(await subject.run(() => {calls += 1; return 1;}), 1);
  await assert.rejects(subject.run(() => {calls += 1;}), limited);
  at = 10;
  assert.equal(await subject.run(() => {calls += 1; return 2;}), 2);
  await Promise.resolve();
  assert.equal(calls, 2);
});

test('B04 concurrent rejection consumes no extra attempt and never runs after release', BOUNDED, async t => {
  let calls = 0;
  const subject = gate({maxConcurrent: 1, maxAttempts: 2});
  const hold = deferred(t);
  const first = subject.run(() => hold.promise);
  await assert.rejects(subject.run(() => {calls += 1;}), limited);
  hold.resolve(1);
  await first;
  assert.equal(await subject.run(() => 'last admitted'), 'last admitted');
  await assert.rejects(subject.run(() => {calls += 1;}), limited);
  await Promise.resolve();
  assert.equal(calls, 0);
});

test('B05 same timestamp admits exactly the available window budget', BOUNDED, async () => {
  const subject = gate({maxAttempts: 2, clock: () => 7});
  assert.equal(await subject.run(() => 1), 1);
  assert.equal(await subject.run(() => 2), 2);
  await assert.rejects(subject.run(() => assert.fail('same timestamp exhausted')), limited);
});

test('B06 the millisecond before the boundary does not reset attempts', BOUNDED, async () => {
  let at = 7;
  const subject = gate({maxAttempts: 1, windowMs: 10, clock: () => at});
  await subject.run(() => 1);
  at = 16;
  await assert.rejects(subject.run(() => assert.fail('at-start is nine')), limited);
});

test('B07 the exact closed window boundary resets attempts', BOUNDED, async () => {
  let at = 7;
  const subject = gate({maxAttempts: 1, windowMs: 10, clock: () => at});
  await subject.run(() => 1);
  at = 17;
  assert.equal(await subject.run(() => 2), 2);
  await assert.rejects(subject.run(() => assert.fail('new window spent')), limited);
});

test('B08 the smallest window resets only when the observation advances by one', BOUNDED, async () => {
  let at = 0;
  const subject = gate({maxAttempts: 1, windowMs: 1, clock: () => at});
  await subject.run(() => 0);
  await assert.rejects(subject.run(() => assert.fail('same zero')), limited);
  at = 1;
  assert.equal(await subject.run(() => 1), 1);
  at = 2;
  assert.equal(await subject.run(() => 2), 2);
});

test('B09 a later success inside a window does not slide its starting point', BOUNDED, async () => {
  let at = 7;
  const subject = gate({maxAttempts: 2, windowMs: 10, clock: () => at});
  await subject.run(() => 'start');
  at = 16;
  await subject.run(() => 'same window');
  at = 17;
  assert.equal(await subject.run(() => 'exact original boundary'), 'exact original boundary');
});

test('B10 a large safe-integer jump resets once and anchors the new window at that observation', BOUNDED, async () => {
  let at = 0;
  const subject = gate({maxAttempts: 1, windowMs: 10, clock: () => at});
  await subject.run(() => 1);
  at = MAX - 5;
  assert.equal(await subject.run(() => 2), 2);
  at = MAX;
  await assert.rejects(subject.run(() => assert.fail('only five since the new anchor')), limited);
});

test('B11 maximum window accepts its exact safe-integer boundary', BOUNDED, async () => {
  let at = 0;
  const subject = gate({maxAttempts: 1, windowMs: MAX, clock: () => at});
  await subject.run(() => 1);
  at = MAX - 1;
  await assert.rejects(subject.run(() => assert.fail('one millisecond short')), limited);
  at = MAX;
  assert.equal(await subject.run(() => 2), 2);
});

test('B12 a window starting near MAX_SAFE_INTEGER uses an exact representable difference', BOUNDED, async () => {
  let at = MAX - 5;
  const subject = gate({maxAttempts: 1, windowMs: 5, clock: () => at});
  await subject.run(() => 1);
  at = MAX - 1;
  await assert.rejects(subject.run(() => assert.fail('four milliseconds')), limited);
  at = MAX;
  assert.equal(await subject.run(() => 2), 2);
});

test('B13 an old active work item survives a new window and still blocks concurrency', BOUNDED, async t => {
  let at = 0, oldCalls = 0, refusedCalls = 0;
  const subject = gate({maxConcurrent: 1, maxAttempts: 1, clock: () => at});
  const hold = deferred(t);
  const old = subject.run(() => {oldCalls += 1; return hold.promise;});
  at = 10;
  await assert.rejects(subject.run(() => {refusedCalls += 1;}), limited);
  at = 100;
  await assert.rejects(subject.run(() => {refusedCalls += 1;}), limited);
  assert.equal(oldCalls, 1); assert.equal(refusedCalls, 0);
  hold.resolve('old survives');
  assert.equal(await old, 'old survives');
  assert.equal(await subject.run(() => 'first at 100'), 'first at 100');
});

test('B14 releasing one of two old active items frees exactly one slot in the new window', BOUNDED, async t => {
  let at = 0;
  const subject = gate({maxConcurrent: 2, maxAttempts: 2, clock: () => at});
  const a = deferred(t), b = deferred(t), c = deferred(t), d = deferred(t);
  const pa = subject.run(() => a.promise), pb = subject.run(() => b.promise);
  at = 10;
  await assert.rejects(subject.run(() => assert.fail('both old slots occupied')), limited);
  a.resolve('a'); await pa;
  const pc = subject.run(() => c.promise);
  await assert.rejects(subject.run(() => assert.fail('old b plus new c')), limited);
  c.resolve('c'); await pc;
  const pd = subject.run(() => d.promise);
  b.resolve('b'); d.resolve('d');
  assert.deepEqual(await Promise.all([pb, pd]), ['b', 'd']);
  await assert.rejects(subject.run(() => assert.fail('two new-window attempts used')), limited);
});

test('B15 old work rejection cannot refund attempts already used in a newer window', BOUNDED, async t => {
  let at = 0;
  const sentinel = new Error('old failure');
  const subject = gate({maxConcurrent: 2, maxAttempts: 1, clock: () => at});
  const hold = deferred(t);
  const old = outcome(subject.run(() => hold.promise));
  at = 10;
  assert.equal(await subject.run(() => 'new window used'), 'new window used');
  hold.reject(sentinel);
  const rejected = await old;
  assert.equal(rejected.ok, false); assert.strictEqual(rejected.reason, sentinel);
  await assert.rejects(subject.run(() => assert.fail('new attempt not refunded')), limited);
});

test('B16 a finite same-turn burst admits only capacity and preserves one remaining attempt', BOUNDED, async t => {
  const subject = gate({maxConcurrent: 3, maxAttempts: 4});
  const hold = deferred(t);
  let calls = 0;
  const observed = Array.from({length: 8}, () => outcome(subject.run(() => {calls += 1; return hold.promise;})));
  assert.equal(calls, 3);
  hold.resolve('settled');
  const results = await Promise.all(observed);
  assert.equal(results.filter(result => result.ok).length, 3);
  for (const rejected of results.filter(result => !result.ok)) limited(rejected.reason);
  assert.equal(await subject.run(() => 'fourth attempt'), 'fourth attempt');
  await assert.rejects(subject.run(() => assert.fail('four used attempts')), limited);
});

test('B17 one shared returned Promise still counts as two independent active work items', BOUNDED, async t => {
  const subject = gate({maxConcurrent: 2});
  const hold = deferred(t);
  const a = subject.run(() => hold.promise), b = subject.run(() => hold.promise);
  await assert.rejects(subject.run(() => assert.fail('shared promise occupies two slots')), limited);
  hold.resolve('shared');
  assert.deepEqual(await Promise.all([a, b]), ['shared', 'shared']);
  assert.equal(await subject.run(() => 'released'), 'released');
});

test('B18 different gates do not share active work or attempts', BOUNDED, async t => {
  const a = gate({maxConcurrent: 1, maxAttempts: 1}), b = gate({maxConcurrent: 1, maxAttempts: 1});
  const hold = deferred(t);
  const active = a.run(() => hold.promise);
  assert.equal(await b.run(() => 'b first'), 'b first');
  await assert.rejects(a.run(() => assert.fail('a full')), limited);
  await assert.rejects(b.run(() => assert.fail('b spent')), limited);
  hold.resolve('a first');
  assert.equal(await active, 'a first');
});

test('B19 different gates maintain separate last-observation clocks', BOUNDED, async () => {
  let at = 100;
  const a = gate({clock: () => at}), b = gate({clock: () => at});
  assert.equal(await a.run(() => 'a'), 'a');
  at = 0;
  assert.equal(await b.run(() => 'b'), 'b');
  await assert.rejects(a.run(() => assert.fail('a clock went backwards')), internal);
});

test('B20 valid-work rate denials do not invoke callbacks or assimilate their potential values', BOUNDED, async () => {
  let calls = 0, thenCalls = 0;
  const subject = gate({maxAttempts: 1});
  await subject.run(() => 1);
  await assert.rejects(subject.run(() => {calls += 1; return {then() {thenCalls += 1;}};}), limited);
  assert.equal(calls, 0); assert.equal(thenCalls, 0);
});

// S: value/error identity, PromiseLike settlement, release-once, and work reentry.
test('S01 synchronous return values including undefined preserve identity', BOUNDED, async () => {
  const values = [undefined, null, false, true, 0, -0, NaN, 'value', 1n, Symbol('value'), Object.freeze({value: 1})];
  const subject = gate({maxConcurrent: 1, maxAttempts: values.length});
  for (const value of values) assert.strictEqual(await subject.run(() => value), value);
});

test('S02 resolved native Promise and custom thenable preserve object identity', BOUNDED, async () => {
  const value = Object.freeze({sentinel: true});
  const subject = gate({maxConcurrent: 1});
  assert.strictEqual(await subject.run(() => Promise.resolve(value)), value);
  assert.strictEqual(await subject.run(() => ({then(resolve) {resolve(value);}})), value);
});

test('S03 synchronous work throws preserve Error, object, and primitive identity', BOUNDED, async () => {
  const reasons = [new Error('sync'), Object.freeze({reason: 1}), undefined, null, false, 0, 'sync', Symbol('sync')];
  const subject = gate({maxConcurrent: 1, maxAttempts: reasons.length});
  for (const reason of reasons) await sameFailure(subject.run(() => {throw reason;}), reason);
});

test('S04 native Promise rejection preserves identity and immediately releases capacity', BOUNDED, async () => {
  const reason = new Error('native rejection');
  const subject = gate({maxConcurrent: 1});
  await sameFailure(subject.run(() => Promise.reject(reason)), reason);
  assert.equal(await subject.run(() => 'next'), 'next');
});

test('S05 custom thenable rejection preserves identity and releases capacity', BOUNDED, async () => {
  const reason = Object.freeze({kind: 'thenable rejection'});
  const subject = gate({maxConcurrent: 1});
  await sameFailure(subject.run(() => ({then(resolve, reject) {reject(reason);}})), reason);
  assert.equal(await subject.run(() => 'next'), 'next');
});

test('S06 throwing then accessor is a work failure with original identity', BOUNDED, async () => {
  const reason = new Error('then getter');
  const subject = gate({maxConcurrent: 1});
  const value = Object.defineProperty({}, 'then', {get() {throw reason;}});
  await sameFailure(subject.run(() => value), reason);
  assert.equal(await subject.run(() => 'released'), 'released');
});

test('S07 a then method throwing before settlement preserves its thrown reason', BOUNDED, async () => {
  const reason = Symbol('then throw');
  const subject = gate({maxConcurrent: 1});
  await sameFailure(subject.run(() => ({then() {throw reason;}})), reason);
  assert.equal(await subject.run(() => 'released'), 'released');
});

test('S08 non-callable then values are ordinary successful results', BOUNDED, async () => {
  const subject = gate({maxConcurrent: 1});
  for (const then of [undefined, null, 0, 'not callable']) {
    const value = Object.freeze({then});
    assert.strictEqual(await subject.run(() => value), value);
  }
});

test('S09 nested thenables are fully assimilated before active capacity is released', BOUNDED, async t => {
  const subject = gate({maxConcurrent: 1});
  const hold = deferred(t);
  const value = Object.freeze({nested: true});
  const pending = subject.run(() => ({then(resolve) {resolve({then(innerResolve) {innerResolve(hold.promise);}});}}));
  await assert.rejects(subject.run(() => assert.fail('nested assimilation still active')), limited);
  hold.resolve(value);
  assert.strictEqual(await pending, value);
  assert.equal(await subject.run(() => 'next'), 'next');
});

test('S10 repeated resolve then reject and throw preserve first value and release only one slot', BOUNDED, async t => {
  const subject = gate({maxConcurrent: 2, maxAttempts: 8});
  const sentinel = deferred(t), next = deferred(t);
  const active = subject.run(() => sentinel.promise);
  const value = Object.freeze({first: true}), error = new Error('late throw');
  assert.strictEqual(await subject.run(() => ({then(resolve, reject) {
    resolve(value); resolve('ignored'); reject(error); throw error;
  }})), value);
  const admitted = subject.run(() => next.promise);
  await assert.rejects(subject.run(() => assert.fail('release must be exactly once')), limited);
  sentinel.resolve('old'); next.resolve('new');
  assert.deepEqual(await Promise.all([active, admitted]), ['old', 'new']);
});

test('S11 repeated reject then resolve and throw preserve first reason and release only one slot', BOUNDED, async t => {
  const subject = gate({maxConcurrent: 2, maxAttempts: 8});
  const sentinel = deferred(t), next = deferred(t);
  const active = subject.run(() => sentinel.promise);
  const reason = Object.freeze({first: 'rejection'});
  await sameFailure(subject.run(() => ({then(resolve, reject) {
    reject(reason); reject(new Error('ignored')); resolve('ignored'); throw new Error('also ignored');
  }})), reason);
  const admitted = subject.run(() => next.promise);
  await assert.rejects(subject.run(() => assert.fail('rejection releases exactly once')), limited);
  sentinel.resolve('old'); next.resolve('new');
  assert.deepEqual(await Promise.all([active, admitted]), ['old', 'new']);
});

test('S12 deferred Promise remains active until settlement and then frees its single slot', BOUNDED, async t => {
  const subject = gate({maxConcurrent: 1});
  const hold = deferred(t);
  const pending = subject.run(() => hold.promise);
  await assert.rejects(subject.run(() => assert.fail('pending')), limited);
  hold.resolve('settled'); hold.resolve('ignored'); hold.reject(new Error('ignored'));
  assert.equal(await pending, 'settled');
  assert.equal(await subject.run(() => 'one release'), 'one release');
});

test('S13 each admitted failure kind consumes its window attempt until the exact boundary', BOUNDED, async () => {
  const reason = new Error('work failure');
  const failures = [() => {throw reason;}, () => Promise.reject(reason), () => ({then(resolve, reject) {reject(reason);}})];
  for (const fail of failures) {
    let at = 0;
    const subject = gate({maxConcurrent: 1, maxAttempts: 1, clock: () => at});
    await sameFailure(subject.run(fail), reason);
    await assert.rejects(subject.run(() => assert.fail('failure does not refund attempt')), limited);
    at = 10;
    assert.equal(await subject.run(() => 'new window'), 'new window');
  }
});

test('S14 a then-accessor failure also consumes the admitted window budget', BOUNDED, async () => {
  const reason = new Error('getter failure');
  const subject = gate({maxAttempts: 1});
  await sameFailure(subject.run(() => Object.defineProperty({}, 'then', {get() {throw reason;}})), reason);
  await assert.rejects(subject.run(() => assert.fail('getter failure spent attempt')), limited);
});

test('S15 synchronous callback reentry obeys occupied concurrency and spends no inner attempt', BOUNDED, async () => {
  const subject = gate({maxConcurrent: 1, maxAttempts: 2});
  let inner, calls = 0;
  assert.equal(await subject.run(() => {inner = outcome(subject.run(() => {calls += 1;})); return 'outer';}), 'outer');
  const rejected = await inner;
  assert.equal(rejected.ok, false); limited(rejected.reason);
  assert.equal(calls, 0);
  assert.equal(await subject.run(() => 'second attempt'), 'second attempt');
});

test('S16 callback reentry is admitted when both budgets have room', BOUNDED, async () => {
  const subject = gate({maxConcurrent: 2, maxAttempts: 2});
  const value = Object.freeze({from: 'inner'});
  let calls = 0;
  const result = subject.run(() => subject.run(() => {calls += 1; return value;}));
  assert.strictEqual(await result, value);
  assert.equal(calls, 1);
  await assert.rejects(subject.run(() => assert.fail('outer and inner both spent attempts')), limited);
});

test('S17 attempt exhaustion blocks callback reentry even when concurrency has room', BOUNDED, async () => {
  const subject = gate({maxConcurrent: 2, maxAttempts: 1});
  let inner, calls = 0;
  assert.equal(await subject.run(() => {inner = outcome(subject.run(() => {calls += 1;})); return 'outer';}), 'outer');
  const rejected = await inner;
  assert.equal(rejected.ok, false); limited(rejected.reason);
  assert.equal(calls, 0);
});

test('S18 reentry from an awaited thenable obeys the same occupied capacity', BOUNDED, async () => {
  const subject = gate({maxConcurrent: 1, maxAttempts: 2});
  let inner;
  assert.equal(await subject.run(() => ({then(resolve) {
    inner = outcome(subject.run(() => assert.fail('thenable reentry')));
    resolve('outer thenable');
  }})), 'outer thenable');
  const rejected = await inner;
  assert.equal(rejected.ok, false); limited(rejected.reason);
  assert.equal(await subject.run(() => 'last attempt'), 'last attempt');
});

test('S19 reentrant rejection returned by work preserves that DomainError identity', BOUNDED, async () => {
  const subject = gate({maxConcurrent: 1, maxAttempts: 2});
  let inner;
  const outer = outcome(subject.run(() => {inner = outcome(subject.run(() => assert.fail('nested'))); return inner.then(result => {throw result.reason;});}));
  const [a, b] = await Promise.all([outer, inner]);
  assert.equal(a.ok, false); assert.equal(b.ok, false);
  limited(a.reason); assert.strictEqual(a.reason, b.reason);
  assert.equal(await subject.run(() => 'capacity released'), 'capacity released');
});

test('S20 a thenable can reenter after advancing the window but cannot bypass active work', BOUNDED, async () => {
  let at = 0, inner;
  const subject = gate({maxConcurrent: 1, maxAttempts: 1, clock: () => at});
  assert.equal(await subject.run(() => ({then(resolve) {
    at = 10;
    inner = outcome(subject.run(() => assert.fail('old active survives rollover')));
    resolve('old complete');
  }})), 'old complete');
  const rejected = await inner;
  assert.equal(rejected.ok, false); limited(rejected.reason);
  assert.equal(await subject.run(() => 'new-window admission remains'), 'new-window admission remains');
});
