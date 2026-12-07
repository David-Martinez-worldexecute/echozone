import type {Principal} from '../../core/contracts.ts';
import {DomainError, demand, requirePrincipal} from '../../core/errors.ts';
import type {QueryPort} from './session-repository.ts';
import type {AuthSessionRevoker} from './revocation-types.ts';

// One conditional soft revocation. No token, ambient storage, history deletion or retry.
const REVOKE_CURRENT = `UPDATE auth_sessions AS s
SET revoked_at = $4::timestamptz
FROM users AS u
WHERE s.id = $1
  AND s.owner_id = $2
  AND s.token_digest = $3
  AND u.id = s.owner_id
  AND u.disabled_at IS NULL
  AND s.revoked_at IS NULL
  AND s.created_at <= $4::timestamptz
  AND s.expires_at > $4::timestamptz
RETURNING s.id AS "id", s.owner_id AS "ownerId",
  s.token_digest AS "tokenDigest", s.revoked_at AS "revokedAt"`;

const PRINCIPAL_FIELDS = ['kind', 'userId', 'sessionId'] as const;
const ROW_FIELDS = ['id', 'ownerId', 'tokenDigest', 'revokedAt'] as const;

function validDigest(value: unknown): value is string {
  return typeof value === 'string' && value.length === 64 && /^[a-f0-9]{64}$/.test(value);
}

/** Exact own data fields only; inspecting a field never invokes its getter. */
function ownFields(value: unknown, expected: readonly string[]): Record<string, unknown> {
  demand(value !== null && typeof value === 'object' && !Array.isArray(value), 'INTERNAL_ERROR');
  const prototype = Object.getPrototypeOf(value);
  demand(prototype === Object.prototype || prototype === null, 'INTERNAL_ERROR');
  const keys = Reflect.ownKeys(value);
  demand(keys.length === expected.length && keys.every(key => typeof key === 'string' && expected.includes(key)), 'INTERNAL_ERROR');
  const fields: Record<string, unknown> = Object.create(null);
  for (const key of expected) {
    const property = Object.getOwnPropertyDescriptor(value, key);
    demand(property && Object.prototype.hasOwnProperty.call(property, 'value'), 'INTERNAL_ERROR');
    fields[key] = property.value;
  }
  return fields;
}

function prepare(principal: unknown, tokenDigest: unknown, at: number): Readonly<{
  actor: Principal; digest: string; instant: string;
}> {
  try {
    const actor = requirePrincipal(ownFields(principal, PRINCIPAL_FIELDS));
    demand(validDigest(tokenDigest), 'INTERNAL_ERROR');
    demand(Number.isSafeInteger(at) && Math.abs(at) <= 8640000000000000, 'INTERNAL_ERROR');
    return {actor, digest: tokenDigest, instant: new Date(at).toISOString()};
  } catch {
    // Bad internal inputs, including hostile objects, never become authentication errors.
    throw new DomainError('INTERNAL_ERROR');
  }
}

function revoked(result: unknown, actor: Principal, digest: string, at: number): boolean {
  try {
    demand(result !== null && typeof result === 'object' && !Array.isArray(result), 'INTERNAL_ERROR');
    // pg QueryResult may be a class instance; rows itself must be own data.
    const property = Object.getOwnPropertyDescriptor(result, 'rows');
    demand(property && Object.prototype.hasOwnProperty.call(property, 'value'), 'INTERNAL_ERROR');
    const rows: unknown = property.value;
    demand(Array.isArray(rows), 'INTERNAL_ERROR');
    const length = Object.getOwnPropertyDescriptor(rows, 'length');
    demand(length && Object.prototype.hasOwnProperty.call(length, 'value'), 'INTERNAL_ERROR');
    demand(length.value === 0 || length.value === 1, 'INTERNAL_ERROR');
    if (length.value === 0) return false;
    const first = Object.getOwnPropertyDescriptor(rows, '0');
    demand(first && Object.prototype.hasOwnProperty.call(first, 'value'), 'INTERNAL_ERROR');
    const row = ownFields(first.value, ROW_FIELDS);
    demand(row.id === actor.sessionId && row.ownerId === actor.userId && row.tokenDigest === digest, 'INTERNAL_ERROR');
    demand(row.revokedAt instanceof Date, 'INTERNAL_ERROR');
    const time = Date.prototype.getTime.call(row.revokedAt);
    demand(Number.isSafeInteger(time) && time === at, 'INTERNAL_ERROR');
    return true;
  } catch {
    // Result accessors, revoked proxies and invalid Date internals use the fixed 500.
    throw new DomainError('INTERNAL_ERROR');
  }
}

/** Construction is inert; query failures keep their original identity. */
export function createPgSessionRevoker(database: QueryPort): AuthSessionRevoker {
  return Object.freeze({
    async revokeCurrent(principal: Principal, tokenDigest: string, at: number): Promise<boolean> {
      const {actor, digest, instant} = prepare(principal, tokenDigest, at);
      const result = await database.query(REVOKE_CURRENT, [actor.sessionId, actor.userId, digest, instant]);
      return revoked(result, actor, digest, at);
    },
  });
}
