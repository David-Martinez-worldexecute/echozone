import {DomainError, demand, identifier} from '../../core/errors.ts';
import type {AuthSessionReader, StoredAuthSession} from './session-types.ts';

/** An injected query capability only; construction opens no connection. */
export type QueryPort = {
  query(text: string, values: string[]): Promise<{rows: unknown[]}>;
};

// Keep SQL static. Only a digest is bound; a Bearer token never reaches this port.
const SELECT_SESSION = `SELECT
  s.id AS "id",
  s.owner_id AS "ownerId",
  s.token_digest AS "tokenDigest",
  s.created_at AS "createdAt",
  s.expires_at AS "expiresAt",
  s.revoked_at AS "revokedAt",
  u.id AS "ownerUserId",
  u.disabled_at AS "ownerDisabledAt"
FROM auth_sessions s
JOIN users u ON u.id = s.owner_id
WHERE s.token_digest = $1
LIMIT 2`;

const ROW_FIELDS = [
  'id', 'ownerId', 'tokenDigest', 'createdAt', 'expiresAt', 'revokedAt',
  'ownerUserId', 'ownerDisabledAt',
] as const;

function validDigest(value: unknown): value is string {
  return typeof value === 'string' && value.length === 64 && /^[a-f0-9]{64}$/.test(value);
}

/** Read descriptors, not properties: required fields must be own data fields. */
function ownFields(value: unknown): Record<string, unknown> {
  demand(value !== null && typeof value === 'object' && !Array.isArray(value), 'INTERNAL_ERROR');
  const prototype = Object.getPrototypeOf(value);
  demand(prototype === Object.prototype || prototype === null, 'INTERNAL_ERROR');
  const fields: Record<string, unknown> = Object.create(null);
  for (const key of ROW_FIELDS) {
    const property = Object.getOwnPropertyDescriptor(value, key);
    demand(property && Object.prototype.hasOwnProperty.call(property, 'value'), 'INTERNAL_ERROR');
    fields[key] = property.value;
  }
  return fields;
}

/** Accept pg's default TIMESTAMPTZ Date values, with no string/number coercion. */
function milliseconds(value: unknown): number {
  demand(value instanceof Date, 'INTERNAL_ERROR');
  const result = Date.prototype.getTime.call(value);
  demand(Number.isSafeInteger(result), 'INTERNAL_ERROR');
  return result;
}

function nullableMilliseconds(value: unknown): number | null {
  return value === null ? null : milliseconds(value);
}

function storedSession(result: unknown, expectedDigest: string): StoredAuthSession | null {
  try {
    demand(result !== null && typeof result === 'object' && !Array.isArray(result), 'INTERNAL_ERROR');
    // pg QueryResult can be a class instance; its rows must still be own data.
    const rowsProperty = Object.getOwnPropertyDescriptor(result, 'rows');
    demand(rowsProperty && Object.prototype.hasOwnProperty.call(rowsProperty, 'value'), 'INTERNAL_ERROR');
    const rows: unknown = rowsProperty.value;
    demand(Array.isArray(rows) && rows.length <= 1, 'INTERNAL_ERROR');
    if (rows.length === 0) return null;
    const first = Object.getOwnPropertyDescriptor(rows, '0');
    demand(first && Object.prototype.hasOwnProperty.call(first, 'value'), 'INTERNAL_ERROR');
    const row = ownFields(first.value);
    demand(identifier(row.id) && identifier(row.ownerId) && identifier(row.ownerUserId), 'INTERNAL_ERROR');
    demand(row.ownerId === row.ownerUserId, 'INTERNAL_ERROR');
    demand(validDigest(row.tokenDigest) && row.tokenDigest === expectedDigest, 'INTERNAL_ERROR');
    return Object.freeze({
      id: row.id,
      ownerId: row.ownerId,
      tokenDigest: row.tokenDigest,
      createdAt: milliseconds(row.createdAt),
      expiresAt: milliseconds(row.expiresAt),
      revokedAt: nullableMilliseconds(row.revokedAt),
      owner: Object.freeze({id: row.ownerUserId, disabledAt: nullableMilliseconds(row.ownerDisabledAt)}),
    });
  } catch {
    // Invalid result shapes (including hostile descriptors) use the fixed 500.
    throw new DomainError('INTERNAL_ERROR');
  }
}

/** Query failures deliberately propagate unchanged to the common HTTP mapper. */
export function createPgSessionReader(database: QueryPort): AuthSessionReader {
  return Object.freeze({
    async findByTokenDigest(tokenDigest: string): Promise<StoredAuthSession | null> {
      demand(validDigest(tokenDigest), 'INTERNAL_ERROR');
      const result = await database.query(SELECT_SESSION, [tokenDigest]);
      return storedSession(result, tokenDigest);
    },
  });
}
