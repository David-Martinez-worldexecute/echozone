import {types} from 'node:util';
import type {Principal} from '../../core/contracts.ts';
import {DomainError, demand} from '../../core/errors.ts';
import type {ExpressionSessionReader, ExpressionSessionView, RevalidateExpressionPrincipal} from './types.ts';

const time = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && Math.abs(value) <= 8640000000000000;
const id = (value: unknown): value is string => typeof value === 'string' && value.length >= 1 && value.length <= 100 && !/[^A-Za-z0-9_-]/.test(value);
function own(value: object, key: string): unknown {
  const property = Object.getOwnPropertyDescriptor(value, key);
  demand(property && Object.hasOwn(property, 'value'), 'INTERNAL_ERROR');
  return property.value;
}
function plain(value: unknown): value is object {
  if (value === null || typeof value !== 'object' || types.isProxy(value) || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === null || prototype === Object.prototype;
}
function authenticated(value: unknown): Principal {
  try {
    demand(plain(value), 'AUTH_REQUIRED');
    const kind = own(value, 'kind'), userId = own(value, 'userId'), sessionId = own(value, 'sessionId');
    demand(kind === 'authenticated' && id(userId) && id(sessionId), 'AUTH_REQUIRED');
    return Object.freeze({kind, userId, sessionId});
  } catch {throw new DomainError('AUTH_REQUIRED');}
}

/** Explicit forbidden-character check also rejects a final newline. No coercion. */
export function parseExpressionSessionId(input: unknown): string {
  demand(id(input), 'INPUT_INVALID');
  return input;
}

/** Metadata only; this detached projection grants neither saving nor AI permission. */
export function projectExpressionSession(principal: unknown, sessionId: unknown, stored: unknown, now: number): ExpressionSessionView {
  const actor = authenticated(principal);
  const expected = parseExpressionSessionId(sessionId);
  demand(time(now), 'INTERNAL_ERROR');
  if (stored === null) throw new DomainError('RESOURCE_NOT_FOUND');
  let storedId: string, createdAt: number;
  try {
    demand(plain(stored) && Reflect.ownKeys(stored).length === 3, 'INTERNAL_ERROR');
    const found = own(stored, 'sessionId'), owner = own(stored, 'ownerId'), created = own(stored, 'createdAt');
    demand(id(found) && found === expected && id(owner) && owner === actor.userId, 'INTERNAL_ERROR');
    demand(time(created) && created <= now, 'INTERNAL_ERROR');
    storedId = found; createdAt = created;
  } catch {throw new DomainError('INTERNAL_ERROR');}
  return Object.freeze({sessionId: storedId, createdAt: new Date(createdAt).toISOString()});
}

/** Revalidate even a missing row before projection; this is an observed I/O check. */
export async function readExpressionSession(principal: unknown, sessionId: unknown, reader: ExpressionSessionReader, clock: () => number, revalidate: RevalidateExpressionPrincipal): Promise<ExpressionSessionView> {
  const actor = authenticated(principal);
  const expected = parseExpressionSessionId(sessionId);
  let find: ExpressionSessionReader['findForOwner'];
  try {
    demand(reader !== null && typeof reader === 'object' && !types.isProxy(reader) && !Array.isArray(reader), 'INTERNAL_ERROR');
    demand(typeof clock === 'function' && !types.isProxy(clock) && typeof revalidate === 'function' && !types.isProxy(revalidate), 'INTERNAL_ERROR');
    const method = own(reader, 'findForOwner');
    demand(typeof method === 'function' && !types.isProxy(method), 'INTERNAL_ERROR');
    find = method as ExpressionSessionReader['findForOwner'];
  } catch {throw new DomainError('INTERNAL_ERROR');}
  const stored: unknown = await Reflect.apply(find, reader, [expected, actor.userId]);
  const current = authenticated(await Reflect.apply(revalidate, undefined, []));
  demand(current.userId === actor.userId && current.sessionId === actor.sessionId, 'AUTH_REQUIRED');
  return projectExpressionSession(current, expected, stored, Reflect.apply(clock, undefined, []));
}
