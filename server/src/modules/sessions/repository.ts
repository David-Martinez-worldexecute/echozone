import {types} from 'node:util';
import {DomainError, demand} from '../../core/errors.ts';
import type {QueryPort} from '../auth/session-repository.ts';
import type {ExpressionSessionReader, StoredExpressionSession} from './types.ts';

const SELECT_EXPRESSION_SESSION = 'SELECT s.id AS "sessionId", s.owner_id AS "ownerId", s.created_at AS "createdAt" FROM "sessions" s WHERE s.id=$1 AND s.owner_id=$2 LIMIT 2';
const dateGetTime = Date.prototype.getTime;
const id = (value: unknown): value is string => typeof value === 'string' && value.length >= 1 && value.length <= 100 && !/[^A-Za-z0-9_-]/.test(value);
const invalidCapability: () => never = () => {throw new TypeError('Explicit expression-session query capability required.');};

/** Inert construction: capture an own data method and its receiver exactly once. */
function captureQuery(database: QueryPort): QueryPort['query'] {
  try {
    if (database === null || typeof database !== 'object' || types.isProxy(database) || Array.isArray(database)) return invalidCapability();
    const property = Object.getOwnPropertyDescriptor(database, 'query');
    if (!property || !Object.hasOwn(property, 'value')) return invalidCapability();
    const query: unknown = property.value;
    if (typeof query !== 'function' || types.isProxy(query)) return invalidCapability();
    return query as QueryPort['query'];
  } catch {return invalidCapability();}
}
function own(value: object, key: string): unknown {
  const property = Object.getOwnPropertyDescriptor(value, key);
  demand(property && Object.hasOwn(property, 'value'), 'INTERNAL_ERROR');
  return property.value;
}
function milliseconds(value: unknown): number {
  demand(value !== null && typeof value === 'object' && !types.isProxy(value), 'INTERNAL_ERROR');
  const at: unknown = Reflect.apply(dateGetTime, value, []);
  demand(typeof at === 'number' && Number.isFinite(at) && Number.isSafeInteger(at), 'INTERNAL_ERROR');
  return at;
}
function storedSession(result: unknown, sessionId: string, ownerId: string): StoredExpressionSession | null {
  try {
    // QueryResult instances are accepted, but required envelopes/rows are own data.
    demand(result !== null && typeof result === 'object' && !types.isProxy(result) && !Array.isArray(result), 'INTERNAL_ERROR');
    const rows = own(result, 'rows');
    demand(rows !== null && typeof rows === 'object' && !types.isProxy(rows) && Array.isArray(rows), 'INTERNAL_ERROR');
    const count = own(rows, 'length');
    demand(count === 0 || count === 1, 'INTERNAL_ERROR');
    if (count === 0) return null;
    const first = own(rows, '0');
    demand(first !== null && typeof first === 'object' && !types.isProxy(first) && !Array.isArray(first), 'INTERNAL_ERROR');
    const prototype = Object.getPrototypeOf(first);
    demand(prototype === null || prototype === Object.prototype, 'INTERNAL_ERROR');
    const found = own(first, 'sessionId'), owner = own(first, 'ownerId'), created = own(first, 'createdAt');
    demand(id(found) && found === sessionId && id(owner) && owner === ownerId, 'INTERNAL_ERROR');
    return Object.freeze({sessionId: found, ownerId: owner, createdAt: milliseconds(created)});
  } catch {throw new DomainError('INTERNAL_ERROR');}
}

/** One owner-scoped SELECT; driver errors retain their original identity. */
export function createPgExpressionSessionReader(database: QueryPort): ExpressionSessionReader {
  const query = captureQuery(database);
  return Object.freeze({
    async findForOwner(sessionId: string, ownerId: string): Promise<StoredExpressionSession | null> {
      demand(id(sessionId) && id(ownerId), 'INTERNAL_ERROR');
      const result: unknown = await Reflect.apply(query, database, [SELECT_EXPRESSION_SESSION, [sessionId, ownerId]]);
      return storedSession(result, sessionId, ownerId);
    },
  });
}
