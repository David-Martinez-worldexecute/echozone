import {randomUUID} from 'node:crypto';
import {types} from 'node:util';
import type {Principal} from '../../core/contracts.ts';
import {demand, type ErrorCode} from '../../core/errors.ts';
import {resolveSessionPrincipal} from '../auth/session-principal.ts';
import {digestSessionToken} from '../auth/session-token.ts';
import type {AuthSessionReader} from '../auth/session-types.ts';
import {projectConsentStatus} from '../consent/service.ts';
import type {ConsentReader} from '../consent/types.ts';
import {projectExpressionSession} from './service.ts';
import type {ExpressionSessionView} from './types.ts';
import type {
  ExpressionSessionCreation, ExpressionSessionCreationRecord,
  ExpressionSessionCreationTransaction, ExpressionSessionCreationTransactions,
} from './create-types.ts';

const validTime = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && Math.abs(value) <= 8640000000000000;
const validId = (value: unknown): value is string =>
  typeof value === 'string' && value.length >= 1 && value.length <= 100 && !/[^A-Za-z0-9_-]/.test(value);

function plain(value: unknown, code: ErrorCode): object {
  demand(value !== null && typeof value === 'object' && !types.isProxy(value) && !Array.isArray(value), code);
  const prototype = Object.getPrototypeOf(value);
  demand(prototype === null || prototype === Object.prototype, code);
  return value;
}
function own(value: object, key: string, code: ErrorCode): unknown {
  const property = Object.getOwnPropertyDescriptor(value, key);
  demand(property && Object.hasOwn(property, 'value'), code);
  return property.value;
}
function snapshot(value: unknown, keys: readonly string[], code: ErrorCode, closed = false): Readonly<Record<string, unknown>> {
  const source = plain(value, code);
  if (closed) demand(Reflect.ownKeys(source).length === keys.length, code);
  const result: Record<string, unknown> = Object.create(null) as Record<string, unknown>;
  for (const key of keys) result[key] = own(source, key, code);
  return Object.freeze(result);
}
function callback(value: unknown): asserts value is (...args: never[]) => unknown {
  demand(typeof value === 'function' && !types.isProxy(value), 'INTERNAL_ERROR');
}
function method<T>(receiver: object, key: string): T {
  const value = own(receiver, key, 'INTERNAL_ERROR');
  callback(value);
  return value as T;
}
function actorSnapshot(value: unknown): Principal {
  const row = snapshot(value, ['kind', 'userId', 'sessionId'], 'AUTH_REQUIRED');
  demand(row.kind === 'authenticated' && validId(row.userId) && validId(row.sessionId), 'AUTH_REQUIRED');
  return Object.freeze({kind: row.kind, userId: row.userId, sessionId: row.sessionId});
}

/** Do not hand unknown proxies/accessors to the older authentication projection. */
function authSnapshot(value: unknown): unknown {
  const row = snapshot(value, ['id', 'ownerId', 'tokenDigest', 'createdAt', 'expiresAt', 'revokedAt', 'owner'], 'AUTH_REQUIRED');
  const owner = snapshot(row.owner, ['id', 'disabledAt'], 'AUTH_REQUIRED');
  demand(validId(row.id) && validId(row.ownerId) && validId(owner.id), 'AUTH_REQUIRED');
  demand(validTime(row.createdAt) && validTime(row.expiresAt), 'AUTH_REQUIRED');
  demand(typeof row.tokenDigest === 'string' && row.tokenDigest.length === 64 && !/[^a-f0-9]/.test(row.tokenDigest), 'AUTH_REQUIRED');
  return Object.freeze({...row, owner});
}

/** Copy bounded own indices, never the caller's iterator or indexed getters. */
function consentSnapshot(value: unknown): readonly unknown[] {
  demand(value !== null && typeof value === 'object' && !types.isProxy(value) && Array.isArray(value), 'INTERNAL_ERROR');
  const prototype = Object.getPrototypeOf(value);
  demand(prototype === Array.prototype || prototype === null, 'INTERNAL_ERROR');
  const length = own(value, 'length', 'INTERNAL_ERROR');
  demand(typeof length === 'number' && Number.isInteger(length) && length >= 0 && length <= 2, 'INTERNAL_ERROR');
  const rows: unknown[] = [];
  for (let index = 0; index < length; index++) {
    rows.push(snapshot(own(value, String(index), 'INTERNAL_ERROR'),
      ['ownerId', 'scope', 'sequence', 'granted', 'createdAt', 'revokedAt', 'expiresAt'], 'INTERNAL_ERROR'));
  }
  return Object.freeze(rows);
}
function demandCloudSave(actor: Principal, rows: unknown, now: number, sequence: number): void {
  const consent = projectConsentStatus(actor, rows, now).consents.find(row => row.scope === 'cloud-save');
  demand(consent !== undefined, 'INTERNAL_ERROR');
  demand(consent.granted && consent.status === 'granted', 'CONSENT_REQUIRED');
  demand(consent.sequence === sequence, 'REVISION_CONFLICT');
}

/** Two own data fields, no defaults or coercion, and no implicit saving. */
export function parseExpressionSessionCreation(input: unknown): ExpressionSessionCreation {
  const row = snapshot(input, ['cloudSave', 'expectedConsentSequence'], 'INPUT_INVALID', true);
  demand(row.cloudSave === true && typeof row.expectedConsentSequence === 'number'
    && Number.isSafeInteger(row.expectedConsentSequence) && row.expectedConsentSequence > 0, 'INPUT_INVALID');
  return Object.freeze({cloudSave: true, expectedConsentSequence: row.expectedConsentSequence});
}

/** Finite transaction composition only; no HTTP, SQL, content or AI side effects. */
export async function createExpressionSession(
  principal: unknown, token: unknown, input: unknown, transactions: ExpressionSessionCreationTransactions,
  clock: () => number = Date.now, makeId: () => string = () => 'exp-session_' + randomUUID(),
): Promise<ExpressionSessionView> {
  // All request admission and outer dependency capture precedes the first await.
  const actor = actorSnapshot(principal), change = parseExpressionSessionCreation(input);
  const digest = digestSessionToken(token);
  const outer = plain(transactions, 'INTERNAL_ERROR');
  const withTransaction = method<ExpressionSessionCreationTransactions['withTransaction']>(outer, 'withTransaction');
  callback(clock); callback(makeId);
  const sampleClock = clock, generateId = makeId;
  let previous: number | undefined, entered = false, repeated = false, closed = false;
  let completed: ExpressionSessionView | undefined;
  const demandOpen = (): void => demand(!closed, 'INTERNAL_ERROR');
  const sample = (): number => {
    demandOpen();
    const now: unknown = Reflect.apply(sampleClock, undefined, []);
    demandOpen();
    demand(validTime(now) && (previous === undefined || now >= previous), 'INTERNAL_ERROR');
    previous = now;
    return now;
  };
  const work = async (candidate: ExpressionSessionCreationTransaction): Promise<ExpressionSessionView> => {
    demandOpen();
    if (entered) { repeated = true; demand(false, 'INTERNAL_ERROR'); }
    entered = true;
    // Capture every receiver and own method before the lock can yield.
    const tx = plain(candidate, 'INTERNAL_ERROR');
    const lock = method<ExpressionSessionCreationTransaction['lockIdentity']>(tx, 'lockIdentity');
    const sessionReader = plain(own(tx, 'sessionReader', 'INTERNAL_ERROR'), 'INTERNAL_ERROR');
    const findSession = method<AuthSessionReader['findByTokenDigest']>(sessionReader, 'findByTokenDigest');
    const consentReader = plain(own(tx, 'consentReader', 'INTERNAL_ERROR'), 'INTERNAL_ERROR');
    const findConsent = method<ConsentReader['findLatestForOwner']>(consentReader, 'findLatestForOwner');
    const insert = method<ExpressionSessionCreationTransaction['insert']>(tx, 'insert');
    const safeReader: AuthSessionReader = Object.freeze({async findByTokenDigest(expected: string): Promise<unknown> {
      demandOpen();
      const row: unknown = await Reflect.apply(findSession, sessionReader, [expected]);
      demandOpen();
      return authSnapshot(row);
    }});
    const authenticate = async (): Promise<number> => {
      demandOpen();
      const current = await resolveSessionPrincipal(token, safeReader, sample);
      demandOpen();
      demand(current.userId === actor.userId && current.sessionId === actor.sessionId, 'AUTH_REQUIRED');
      demand(previous !== undefined, 'INTERNAL_ERROR');
      return previous;
    };
    const latest = async (): Promise<unknown> => {
      demandOpen();
      const rows: unknown = await Reflect.apply(findConsent, consentReader, [actor.userId]);
      demandOpen();
      return rows;
    };

    await Reflect.apply(lock, tx, [actor, digest]);
    demandOpen();
    await authenticate();
    demandOpen();
    const before = await latest();
    demandOpen();
    const createdAt = await authenticate();
    demandOpen();
    demandCloudSave(actor, consentSnapshot(before), createdAt, change.expectedConsentSequence);
    const sessionId: unknown = Reflect.apply(generateId, undefined, []);
    demandOpen();
    demand(validId(sessionId), 'INTERNAL_ERROR');
    const record: ExpressionSessionCreationRecord = Object.freeze({sessionId, ownerId: actor.userId, createdAt});
    const rawStored: unknown = await Reflect.apply(insert, tx, [record]);
    demandOpen();
    await authenticate();
    demandOpen();
    const after = await latest();
    demandOpen();
    const finishedAt = await authenticate();
    demandOpen();
    demandCloudSave(actor, consentSnapshot(after), finishedAt, change.expectedConsentSequence);
    // Adapter data errors must not hide the post-I/O identity/permission result.
    const stored = snapshot(rawStored, ['sessionId', 'ownerId', 'createdAt'], 'INTERNAL_ERROR', true);
    const view = projectExpressionSession(actor, sessionId, stored, finishedAt);
    demand(stored.createdAt === record.createdAt, 'INTERNAL_ERROR');
    completed = view;
    return view;
  };
  let result: unknown;
  try {
    result = await Reflect.apply(withTransaction, outer, [work]);
  } finally {
    // A settled wrapper closes admission and every later async continuation.
    // This cannot retract an insert that an adapter has already received.
    closed = true;
  }
  // The transaction wrapper, including its commit outcome, owns completion.
  demand(!repeated && completed !== undefined && result === completed, 'INTERNAL_ERROR');
  return completed;
}
