import {types} from 'node:util';
import {DomainError, demand, identifier} from '../../core/errors.ts';
import type {QueryPort} from '../auth/session-repository.ts';
import type {StoredUser, UserReader} from './types.ts';

const SELECT_USER = 'SELECT u."id" AS "userId", u."created_at" AS "createdAt", u."disabled_at" AS "disabledAt" FROM "users" u WHERE u."id"=$1 LIMIT 2';
const dateGetTime = Date.prototype.getTime;
const invalidCapability: () => never = () => {
  throw new TypeError('Explicit user query capability required.');
};

/** Capture an own data method without executing getters, proxy traps or queries. */
function captureQuery(database: QueryPort): QueryPort['query'] {
  try {
    if (database === null || typeof database !== 'object' || types.isProxy(database) || Array.isArray(database)) {
      return invalidCapability();
    }
    const property = Object.getOwnPropertyDescriptor(database, 'query');
    if (!property || !Object.hasOwn(property, 'value')) return invalidCapability();
    const query: unknown = property.value;
    if (typeof query !== 'function' || types.isProxy(query)) return invalidCapability();
    return query as QueryPort['query'];
  } catch {
    return invalidCapability();
  }
}

/** Only own data is consumed; unrelated driver columns are never inspected. */
function ownData(value: object, key: string): unknown {
  const property = Object.getOwnPropertyDescriptor(value, key);
  demand(property && Object.hasOwn(property, 'value'), 'INTERNAL_ERROR');
  return property.value;
}

/** Date's internal slot is authoritative, regardless of instance/prototype overrides. */
function milliseconds(value: unknown): number {
  demand(value !== null && typeof value === 'object' && !types.isProxy(value), 'INTERNAL_ERROR');
  const time: unknown = Reflect.apply(dateGetTime, value, []);
  demand(typeof time === 'number' && Number.isFinite(time) && Number.isSafeInteger(time), 'INTERNAL_ERROR');
  return time;
}

function storedUser(result: unknown, expectedUserId: string): StoredUser | null {
  try {
    // A pg QueryResult class instance is valid; its rows must be an own data field.
    demand(result !== null && typeof result === 'object' && !types.isProxy(result) && !Array.isArray(result), 'INTERNAL_ERROR');
    const rows = ownData(result, 'rows');
    demand(rows !== null && typeof rows === 'object' && !types.isProxy(rows) && Array.isArray(rows), 'INTERNAL_ERROR');
    const count = ownData(rows, 'length');
    demand(count === 0 || count === 1, 'INTERNAL_ERROR');
    if (count === 0) return null;

    // A single null/undefined value or hole is malformed, never a missing user.
    const first = ownData(rows, '0');
    demand(first !== null && typeof first === 'object' && !types.isProxy(first) && !Array.isArray(first), 'INTERNAL_ERROR');
    const prototype = Object.getPrototypeOf(first);
    demand(prototype === Object.prototype || prototype === null, 'INTERNAL_ERROR');
    const userId = ownData(first, 'userId');
    const created = ownData(first, 'createdAt');
    const disabled = ownData(first, 'disabledAt');
    demand(identifier(userId) && userId === expectedUserId, 'INTERNAL_ERROR');
    const createdAt = milliseconds(created);
    const disabledAt = disabled === null ? null : milliseconds(disabled);
    demand(disabledAt === null || disabledAt >= createdAt, 'INTERNAL_ERROR');
    return Object.freeze({userId, createdAt, disabledAt});
  } catch {
    // Driver result details (including hostile objects) never escape this boundary.
    throw new DomainError('INTERNAL_ERROR');
  }
}

/** Construction is inert; query failures retain their identity outside the parse catch. */
export function createPgUserReader(database: QueryPort): UserReader {
  const query = captureQuery(database);
  return Object.freeze({
    async findByUserId(userId: string): Promise<StoredUser | null> {
      demand(identifier(userId), 'INTERNAL_ERROR');
      const result: unknown = await Reflect.apply(query, database, [SELECT_USER, [userId]]);
      return storedUser(result, userId);
    },
  });
}
