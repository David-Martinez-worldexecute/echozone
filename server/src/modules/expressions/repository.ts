import {types} from 'node:util';
import {DomainError, demand} from '../../core/errors.ts';
import type {QueryPort} from '../auth/session-repository.ts';
import type {ExpressionReader, StoredExpression} from './types.ts';

const SELECT_EXPRESSION = 'SELECT e.id AS "expressionId", e.owner_id AS "ownerId", e.session_id AS "sessionId", e.content AS "content", e.created_at AS "createdAt" FROM "expressions" e JOIN "sessions" s ON s.id=e.session_id AND s.owner_id=e.owner_id WHERE e.id=$1 AND e.owner_id=$2 LIMIT 2';
const dateGetTime = Date.prototype.getTime;
const id = (value: unknown): value is string => typeof value === 'string' && value.length >= 1 && value.length <= 100 && !/[^A-Za-z0-9_-]/.test(value);
const invalidCapability: () => never = () => {throw new TypeError('Explicit expression query capability required.');};

/** Inert: capture only an own data method and its receiver; never connect or log. */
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
function storedExpression(result: unknown, expressionId: string, ownerId: string): StoredExpression | null {
  try {
    // pg QueryResult instances are allowed; required envelopes and rows are own data.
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
    const found = own(first, 'expressionId'), owner = own(first, 'ownerId'), parent = own(first, 'sessionId');
    const content = own(first, 'content'), created = own(first, 'createdAt');
    demand(id(found) && found === expressionId && id(owner) && owner === ownerId && id(parent), 'INTERNAL_ERROR');
    demand(typeof content === 'string' && content.length >= 1 && content.length <= 20000, 'INTERNAL_ERROR');
    return Object.freeze({expressionId: found, ownerId: owner, sessionId: parent, content, createdAt: milliseconds(created)});
  } catch {throw new DomainError('INTERNAL_ERROR');}
}

/** One parameterized owner read, joined to the same owner's parent; no retries. */
export function createPgExpressionReader(database: QueryPort): ExpressionReader {
  const query = captureQuery(database);
  return Object.freeze({
    async findForOwner(expressionId: string, ownerId: string): Promise<StoredExpression | null> {
      demand(id(expressionId) && id(ownerId), 'INTERNAL_ERROR');
      const result: unknown = await Reflect.apply(query, database, [SELECT_EXPRESSION, [expressionId, ownerId]]);
      return storedExpression(result, expressionId, ownerId);
    },
  });
}
