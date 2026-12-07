import {types} from 'node:util';
import type {Principal} from '../../core/contracts.ts';
import {DomainError, demand} from '../../core/errors.ts';
import {createPgSessionReader} from '../auth/session-repository.ts';
import type {QueryPort} from '../auth/session-repository.ts';
import {createPgConsentReader} from '../consent/repository.ts';
import type {ConsentClient, ConsentPool} from '../consent/write-types.ts';
import type {
  ExpressionSessionCreationRecord, ExpressionSessionCreationTransaction,
  ExpressionSessionCreationTransactions,
} from './create-types.ts';

const BEGIN = 'BEGIN ISOLATION LEVEL READ COMMITTED';
const LOCK_OWNER = 'SELECT id FROM users WHERE id=$1 FOR UPDATE';
const LOCK_SESSION = 'SELECT id FROM auth_sessions WHERE id=$1 AND owner_id=$2 AND token_digest=$3 FOR UPDATE';
const INSERT = 'INSERT INTO sessions (id,owner_id,created_at) VALUES ($1,$2,$3::timestamptz) RETURNING id AS "sessionId",owner_id AS "ownerId",created_at AS "createdAt"';
const AUTH_FIELDS = ['id', 'ownerId', 'tokenDigest', 'createdAt', 'expiresAt', 'revokedAt', 'ownerUserId', 'ownerDisabledAt'];
const CONSENT_FIELDS = ['id', 'ownerId', 'sequence', 'scope', 'granted', 'createdAt', 'revokedAt', 'expiresAt'];
const SESSION_FIELDS = ['sessionId', 'ownerId', 'createdAt'];
const DATE_TIME = Date.prototype.getTime;
const DATE_ISO = Date.prototype.toISOString;
type Identity = Readonly<{userId: string; sessionId: string; digest: string}>;
type ResultKind = 'lock' | 'auth' | 'consent' | 'insert';

const validId = (value: unknown): value is string =>
  typeof value === 'string' && value.length >= 1 && value.length <= 100 && !/[^A-Za-z0-9_-]/.test(value);
const validTime = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && Math.abs(value) <= 8640000000000000;
const validDigest = (value: unknown): value is string =>
  typeof value === 'string' && value.length === 64 && !/[^a-f0-9]/.test(value);

function object(value: unknown): object {
  demand(value !== null && typeof value === 'object' && !types.isProxy(value) && !Array.isArray(value), 'INTERNAL_ERROR');
  return value;
}
function own(value: object, key: string): unknown {
  const property = Object.getOwnPropertyDescriptor(value, key);
  demand(property && Object.hasOwn(property, 'value'), 'INTERNAL_ERROR');
  return property.value;
}
function fields(value: unknown, names: readonly string[], closed = false): Record<string, unknown> {
  const source = object(value), prototype = Object.getPrototypeOf(source);
  demand(prototype === null || prototype === Object.prototype, 'INTERNAL_ERROR');
  if (closed) demand(Reflect.ownKeys(source).length === names.length, 'INTERNAL_ERROR');
  const result: Record<string, unknown> = Object.create(null) as Record<string, unknown>;
  for (const name of names) result[name] = own(source, name);
  return result;
}

/** pg uses inherited data methods. Inspect descriptors without running a getter
 * or a Proxy trap, and retain the actual receiver rather than binding a copy. */
function method<T>(receiver: object, key: string): T {
  let current: object | null = object(receiver);
  while (current !== null) {
    demand(!types.isProxy(current), 'INTERNAL_ERROR');
    const property = Object.getOwnPropertyDescriptor(current, key);
    if (property !== undefined) {
      demand(Object.hasOwn(property, 'value'), 'INTERNAL_ERROR');
      const candidate: unknown = property.value;
      demand(typeof candidate === 'function' && !types.isProxy(candidate), 'INTERNAL_ERROR');
      return candidate as T;
    }
    current = Object.getPrototypeOf(current) as object | null;
  }
  throw new DomainError('INTERNAL_ERROR');
}
function identity(actor: unknown, digest: unknown): Identity {
  let row: Record<string, unknown>;
  try {row = fields(actor, ['kind', 'userId', 'sessionId'], true);}
  catch {throw new DomainError('AUTH_REQUIRED');}
  demand(row.kind === 'authenticated' && validId(row.userId) && validId(row.sessionId), 'AUTH_REQUIRED');
  demand(validDigest(digest), 'INTERNAL_ERROR');
  return Object.freeze({userId: row.userId, sessionId: row.sessionId, digest});
}
function instant(value: unknown): number {
  object(value);
  let result: unknown;
  try {result = Reflect.apply(DATE_TIME, value, []);}
  catch {throw new DomainError('INTERNAL_ERROR');}
  demand(validTime(result), 'INTERNAL_ERROR');
  return result;
}
function date(value: unknown, nullable: boolean): Date | null {
  return nullable && value === null ? null : new Date(instant(value));
}

/** Detach every row BEFORE an older reader can inspect its array, fields or Date.
 * QueryResult itself may be a pg class; only its own data rows are inspected. */
function resultSnapshot(value: unknown, kind: ResultKind): {rows: Record<string, unknown>[]} {
  const rows = own(object(value), 'rows');
  demand(rows !== null && typeof rows === 'object' && !types.isProxy(rows) && Array.isArray(rows), 'INTERNAL_ERROR');
  const length = own(rows, 'length'), maximum = kind === 'consent' ? 2 : 1;
  demand(typeof length === 'number' && Number.isSafeInteger(length) && length >= 0 && length <= maximum, 'INTERNAL_ERROR');
  const names = kind === 'lock' ? ['id'] : kind === 'auth' ? AUTH_FIELDS : kind === 'consent' ? CONSENT_FIELDS : SESSION_FIELDS;
  const copied: Record<string, unknown>[] = [];
  for (let index = 0; index < length; index++) {
    const row = fields(own(rows, String(index)), names, kind === 'insert');
    for (const name of names) {
      if (name === 'createdAt' || (kind === 'auth' && name === 'expiresAt')) row[name] = date(row[name], false);
      else if (name === 'revokedAt' || name === 'expiresAt' || name === 'ownerDisabledAt') row[name] = date(row[name], true);
      else demand(row[name] === null || (typeof row[name] !== 'object' && typeof row[name] !== 'function'), 'INTERNAL_ERROR');
    }
    for (const name of ['id', 'sessionId', 'ownerId', 'ownerUserId']) {
      if (names.includes(name)) demand(validId(row[name]), 'INTERNAL_ERROR');
    }
    if (kind === 'auth') demand(validDigest(row.tokenDigest), 'INTERNAL_ERROR');
    copied.push(Object.freeze(row));
  }
  return Object.freeze({rows: Object.freeze(copied) as Record<string, unknown>[]});
}
function lockFound(result: {rows: Record<string, unknown>[]}, expected: string): boolean {
  if (result.rows.length === 0) return false;
  demand(result.rows[0]?.id === expected, 'INTERNAL_ERROR');
  return true;
}
function insertion(record: unknown, ownerId: string): ExpressionSessionCreationRecord {
  const row = fields(record, SESSION_FIELDS, true);
  demand(validId(row.sessionId) && validId(row.ownerId) && row.ownerId === ownerId && validTime(row.createdAt), 'INTERNAL_ERROR');
  return Object.freeze({sessionId: row.sessionId, ownerId: row.ownerId, createdAt: row.createdAt});
}

/** Inert construction: only withTransaction borrows a client. No retries, global
 * client, HTTP attachment, credential writes, content writes or implicit saves. */
export function createPgExpressionSessionCreationTransactions(pool: ConsentPool): ExpressionSessionCreationTransactions {
  return Object.freeze({
    async withTransaction<T>(work: (tx: ExpressionSessionCreationTransaction) => Promise<T>): Promise<T> {
      demand(typeof work === 'function' && !types.isProxy(work), 'INTERNAL_ERROR');
      const connect = method<ConsentPool['connect']>(pool, 'connect');
      const client: ConsentClient = await Reflect.apply(connect, pool, []);
      let query: ConsentClient['query'] | undefined, release: ConsentClient['release'] | undefined;
      let active = false, begun = false, beginIssued = false, committing = false, failed = false;
      let locked = false, insertReserved = false, pending = 0, operationFailed = false;
      let binding: Identity | null = null, operationError: unknown, discard: Error | undefined;
      const poison = (error: unknown): void => {
        if (!operationFailed) {operationFailed = true; operationError = error;}
      };
      const open = (): void => demand(active && !operationFailed, 'INTERNAL_ERROR');
      const bound = (): Identity => {
        open(); demand(locked && binding !== null, 'INTERNAL_ERROR'); return binding;
      };
      const rawQuery = async (text: string, values: string[]): Promise<unknown> => {
        demand(query !== undefined, 'INTERNAL_ERROR');
        return await Reflect.apply(query, client, [text, values]);
      };
      const safeQuery = async (text: string, values: string[], kind: ResultKind): Promise<{rows: Record<string, unknown>[]}> => {
        open();
        const result: unknown = await rawQuery(text, values);
        open();
        return resultSnapshot(result, kind);
      };
      const readerPort = (kind: 'auth' | 'consent'): QueryPort => Object.freeze({
        query(text: string, values: string[]): Promise<{rows: unknown[]}> {return safeQuery(text, values, kind);},
      });
      const sessions = createPgSessionReader(readerPort('auth'));
      const consents = createPgConsentReader(readerPort('consent'));
      function invoke<R>(action: () => Promise<R>): Promise<R> {
        const task = (async (): Promise<R> => {
          try {
            open(); pending++;
            try {
              const result = await action();
              open(); return result;
            } finally {pending--;}
          } catch (error) {poison(error); throw error;}
        })();
        // Observe the exact returned promise even if work abandons it. Never await
        // abandoned work at the commit gate; close admission and discard instead.
        void task.catch(() => {});
        return task;
      }
      const transaction: ExpressionSessionCreationTransaction = Object.freeze({
        lockIdentity(actor: Principal, digest: string): Promise<void> {
          return invoke(async () => {
            const requested = identity(actor, digest);
            if (binding !== null) {
              demand(locked && binding.userId === requested.userId && binding.sessionId === requested.sessionId
                && binding.digest === requested.digest, 'INTERNAL_ERROR');
              return;
            }
            binding = requested;
            const owner = await safeQuery(LOCK_OWNER, [requested.userId], 'lock');
            open(); demand(lockFound(owner, requested.userId), 'AUTH_REQUIRED');
            const session = await safeQuery(LOCK_SESSION, [requested.sessionId, requested.userId, requested.digest], 'lock');
            open(); demand(lockFound(session, requested.sessionId), 'AUTH_REQUIRED');
            locked = true;
          });
        },
        sessionReader: Object.freeze({
          findByTokenDigest(digest: string): Promise<unknown> {
            return invoke(async () => {
              const actor = bound(); demand(digest === actor.digest, 'INTERNAL_ERROR');
              const result = await sessions.findByTokenDigest(digest);
              open();
              if (result !== null) {
                const row = fields(result, ['id', 'ownerId']);
                demand(row.id === actor.sessionId && row.ownerId === actor.userId, 'INTERNAL_ERROR');
              }
              return result;
            });
          },
        }),
        consentReader: Object.freeze({
          findLatestForOwner(ownerId: string): Promise<unknown> {
            return invoke(async () => {
              const actor = bound(); demand(ownerId === actor.userId, 'INTERNAL_ERROR');
              const result: unknown = await consents.findLatestForOwner(ownerId);
              open(); return result;
            });
          },
        }),
        insert(record: ExpressionSessionCreationRecord): Promise<unknown> {
          return invoke(async () => {
            const actor = bound(); demand(!insertReserved, 'INTERNAL_ERROR');
            // Reserve before validating or awaiting, including a failed first call.
            insertReserved = true;
            const expected = insertion(record, actor.userId);
            const iso = Reflect.apply(DATE_ISO, new Date(expected.createdAt), []) as string;
            const result = await safeQuery(INSERT, [expected.sessionId, expected.ownerId, iso], 'insert');
            open(); demand(result.rows.length === 1, 'INTERNAL_ERROR');
            const row = result.rows[0]; demand(row !== undefined, 'INTERNAL_ERROR');
            const createdAt = instant(row.createdAt);
            demand(row.sessionId === expected.sessionId && row.ownerId === expected.ownerId && createdAt === expected.createdAt, 'INTERNAL_ERROR');
            return Object.freeze({sessionId: expected.sessionId, ownerId: expected.ownerId, createdAt});
          });
        },
      });
      try {
        // Capture cleanup first so a malformed query method can still release a
        // genuine client. Invalid/Proxy cleanup capabilities are never invoked.
        release = method<ConsentClient['release']>(client, 'release');
        query = method<ConsentClient['query']>(client, 'query');
        beginIssued = true;
        await rawQuery(BEGIN, []); begun = true; active = true;
        let result: T;
        try {result = await Reflect.apply(work, undefined, [transaction]) as T;}
        finally {active = false;}
        if (operationFailed) throw operationError;
        demand(pending === 0, 'INTERNAL_ERROR');
        committing = true;
        // A transport failure here has an uncertain commit outcome. No retry or
        // claim that ROLLBACK could retract an already committed transaction.
        await rawQuery('COMMIT', []); begun = false;
        return result;
      } catch (error) {
        active = false; failed = true;
        const primary = operationFailed ? operationError : error;
        if (pending > 0 || committing || !begun) discard = new DomainError('INTERNAL_ERROR');
        if (begun && !committing) {
          try {await rawQuery('ROLLBACK', []);}
          catch {discard = new DomainError('INTERNAL_ERROR');}
        } else if (beginIssued) {
          // BEGIN/COMMIT transport failures do not return this client to the pool.
          discard = new DomainError('INTERNAL_ERROR');
        }
        throw primary;
      } finally {
        active = false;
        if (release !== undefined) {
          try {
            Reflect.apply(release, client, discard === undefined ? [] : [discard]);
          } catch (error) {if (!failed) throw error;}
        }
      }
    },
  });
}
