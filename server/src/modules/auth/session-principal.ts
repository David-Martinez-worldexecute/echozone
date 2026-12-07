import {timingSafeEqual} from 'node:crypto';
import type {Principal} from '../../core/contracts.ts';
import {demand, identifier} from '../../core/errors.ts';
import {digestSessionToken} from './session-token.ts';
import type {AuthSessionReader} from './session-types.ts';

/** Required properties must be own data, never inherited values or getters.
 * Unknown extra properties are neither read nor copied into the Principal.
 */
function ownData(value: unknown, required: readonly string[]): Record<string, unknown> | null {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return null;
  const prototype = Object.getPrototypeOf(value);
  if (prototype !== Object.prototype && prototype !== null) return null;
  for (const key of required) {
    const property = Object.getOwnPropertyDescriptor(value, key);
    if (!property || !Object.prototype.hasOwnProperty.call(property, 'value')) return null;
  }
  return value as Record<string, unknown>;
}

/** Establish identity from a server-controlled session lookup, not request.body.
 * A repository exception is preserved for the existing fixed 500 error mapping.
 * The clock is sampled AFTER the asynchronous lookup: slow reads must not extend
 * an expired session. Persistence actions still recheck identity/consent in their
 * own transaction; this function grants neither cloud saving nor AI processing.
 */
export async function resolveSessionPrincipal(
  token: unknown,
  reader: AuthSessionReader,
  clock: () => number = Date.now,
): Promise<Principal> {
  const expectedDigest = digestSessionToken(token);
  demand(reader !== null && typeof reader === 'object' && typeof reader.findByTokenDigest === 'function', 'INTERNAL_ERROR');
  demand(typeof clock === 'function', 'INTERNAL_ERROR');
  const candidate = await reader.findByTokenDigest(expectedDigest);
  const row = ownData(candidate, ['id', 'ownerId', 'tokenDigest', 'createdAt', 'expiresAt', 'revokedAt', 'owner']);
  demand(row !== null, 'AUTH_REQUIRED');
  const owner = ownData(row.owner, ['id', 'disabledAt']);
  demand(owner !== null, 'AUTH_REQUIRED');
  demand(identifier(row.id) && identifier(row.ownerId) && identifier(owner.id) && owner.id === row.ownerId, 'AUTH_REQUIRED');
  demand(typeof row.tokenDigest === 'string' && /^[a-f0-9]{64}$/.test(row.tokenDigest), 'AUTH_REQUIRED');
  demand(timingSafeEqual(Buffer.from(row.tokenDigest, 'hex'), Buffer.from(expectedDigest, 'hex')), 'AUTH_REQUIRED');
  demand(Number.isSafeInteger(row.createdAt) && Number.isSafeInteger(row.expiresAt), 'AUTH_REQUIRED');
  demand(row.revokedAt === null && owner.disabledAt === null, 'AUTH_REQUIRED');
  const now = clock();
  demand(Number.isSafeInteger(now), 'INTERNAL_ERROR');
  const createdAt = Number(row.createdAt), expiresAt = Number(row.expiresAt);
  demand(expiresAt > createdAt && createdAt <= now && now < expiresAt, 'AUTH_REQUIRED');
  return Object.freeze({kind: 'authenticated', userId: row.ownerId, sessionId: row.id});
}
