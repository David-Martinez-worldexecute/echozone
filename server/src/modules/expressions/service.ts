import {types} from 'node:util';
import type {Principal} from '../../core/contracts.ts';
import {DomainError, demand} from '../../core/errors.ts';
import type {ExpressionReader, ExpressionView, RevalidateExpressionPrincipal} from './types.ts';

const time = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && Math.abs(value) <= 8640000000000000;
const id = (value: unknown): value is string => typeof value === 'string' && value.length >= 1 && value.length <= 100 && !/[^A-Za-z0-9_-]/.test(value);
const original = (value: unknown): value is string => typeof value === 'string' && value.length >= 1 && value.length <= 20000;
const dateToISOString = Date.prototype.toISOString;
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

/** No coercion or final-newline exception. */
export function parseExpressionId(input: unknown): string {
  demand(id(input), 'INPUT_INVALID');
  return input;
}

/** Copy the exact JS string, including whitespace and CR/LF; grant no write/AI capability. */
export function projectExpression(principal: unknown, expressionId: unknown, stored: unknown, now: number): ExpressionView {
  const actor = authenticated(principal);
  const expected = parseExpressionId(expressionId);
  demand(time(now), 'INTERNAL_ERROR');
  if (stored === null) throw new DomainError('RESOURCE_NOT_FOUND');
  let foundId: string, sessionId: string, content: string, createdAt: number;
  try {
    demand(plain(stored) && Reflect.ownKeys(stored).length === 5, 'INTERNAL_ERROR');
    const found = own(stored, 'expressionId'), owner = own(stored, 'ownerId'), parent = own(stored, 'sessionId');
    const text = own(stored, 'content'), created = own(stored, 'createdAt');
    demand(id(found) && found === expected && id(owner) && owner === actor.userId && id(parent), 'INTERNAL_ERROR');
    demand(original(text) && time(created) && created <= now, 'INTERNAL_ERROR');
    foundId = found; sessionId = parent; content = text; createdAt = created;
  } catch {throw new DomainError('INTERNAL_ERROR');}
  return Object.freeze({expressionId: foundId, sessionId, content, createdAt: Reflect.apply(dateToISOString, new Date(createdAt), []) as string});
}

/** A missing row still requires post-read authentication before its fixed 404. */
export async function readExpression(principal: unknown, expressionId: unknown, reader: ExpressionReader, clock: () => number, revalidate: RevalidateExpressionPrincipal): Promise<ExpressionView> {
  const actor = authenticated(principal);
  const expected = parseExpressionId(expressionId);
  let find: ExpressionReader['findForOwner'];
  try {
    demand(reader !== null && typeof reader === 'object' && !types.isProxy(reader) && !Array.isArray(reader), 'INTERNAL_ERROR');
    demand(typeof clock === 'function' && !types.isProxy(clock) && typeof revalidate === 'function' && !types.isProxy(revalidate), 'INTERNAL_ERROR');
    const method = own(reader, 'findForOwner');
    demand(typeof method === 'function' && !types.isProxy(method), 'INTERNAL_ERROR');
    find = method as ExpressionReader['findForOwner'];
  } catch {throw new DomainError('INTERNAL_ERROR');}
  const stored: unknown = await Reflect.apply(find, reader, [expected, actor.userId]);
  const current = authenticated(await Reflect.apply(revalidate, undefined, []));
  demand(current.userId === actor.userId && current.sessionId === actor.sessionId, 'AUTH_REQUIRED');
  return projectExpression(current, expected, stored, Reflect.apply(clock, undefined, []));
}
