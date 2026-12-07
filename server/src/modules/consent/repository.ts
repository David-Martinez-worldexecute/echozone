import {DomainError, demand, identifier} from '../../core/errors.ts';
import {fromDatabaseSequence} from '../../database/integers.ts';
import type {QueryPort} from '../auth/session-repository.ts';
import type {ConsentReader, ConsentScope, StoredConsent} from './types.ts';

// DISTINCT ON selects one latest row per scope; a third row detects a broken result contract.
const SELECT_LATEST_CONSENTS = `SELECT DISTINCT ON (c."scope")
  c."id" AS "id",
  c."owner_id" AS "ownerId",
  c."sequence" AS "sequence",
  c."scope" AS "scope",
  c."granted" AS "granted",
  c."created_at" AS "createdAt",
  c."revoked_at" AS "revokedAt",
  c."expires_at" AS "expiresAt"
FROM "consent_records" c
WHERE c."owner_id"=$1
ORDER BY c."scope",c."sequence" DESC
LIMIT 3`;

const ROW_FIELDS: readonly string[] = [
  'id', 'ownerId', 'sequence', 'scope', 'granted', 'createdAt', 'revokedAt', 'expiresAt',
];
const MAX_SEQUENCE = 9007199254740991n;

/** Required values must be own data fields: never invoke a driver-result getter. */
function ownValue(value: object, key: string): unknown {
  const property = Object.getOwnPropertyDescriptor(value, key);
  demand(property && Object.prototype.hasOwnProperty.call(property, 'value'), 'INTERNAL_ERROR');
  return property.value;
}

function ownFields(value: unknown): Record<string, unknown> {
  demand(value !== null && typeof value === 'object' && !Array.isArray(value), 'INTERNAL_ERROR');
  const prototype = Object.getPrototypeOf(value);
  demand(prototype === Object.prototype || prototype === null, 'INTERNAL_ERROR');
  const fields: Record<string, unknown> = Object.create(null);
  for (const key of ROW_FIELDS) fields[key] = ownValue(value, key);
  return fields;
}

/** Check the original BIGINT representation before using the shared domain conversion. */
function sequenceNumber(value: unknown): number {
  let integer: bigint;
  if (typeof value === 'bigint') {
    integer = value;
  } else {
    demand(typeof value === 'string' && /^[1-9][0-9]{0,15}$/.test(value), 'INTERNAL_ERROR');
    integer = BigInt(value);
  }
  demand(integer >= 1n && integer <= MAX_SEQUENCE, 'INTERNAL_ERROR');
  return fromDatabaseSequence(integer);
}

/** pg's TIMESTAMPTZ Date values only; strings and numeric timestamps are not coerced. */
function milliseconds(value: unknown): number {
  demand(value instanceof Date, 'INTERNAL_ERROR');
  const result = Date.prototype.getTime.call(value);
  demand(Number.isSafeInteger(result), 'INTERNAL_ERROR');
  return result;
}

function nullableMilliseconds(value: unknown): number | null {
  return value === null ? null : milliseconds(value);
}

function storedConsents(result: unknown, expectedOwner: string): readonly StoredConsent[] {
  try {
    demand(result !== null && typeof result === 'object' && !Array.isArray(result), 'INTERNAL_ERROR');
    // A pg QueryResult may be a class instance; its rows must still be own data.
    const rows = ownValue(result, 'rows');
    demand(Array.isArray(rows), 'INTERNAL_ERROR');
    const length = ownValue(rows, 'length');
    demand(typeof length === 'number' && Number.isSafeInteger(length) && length >= 0 && length <= 2, 'INTERNAL_ERROR');
    const seen = new Set<ConsentScope>();
    const consents: StoredConsent[] = [];
    for (let index = 0; index < length; index += 1) {
      const row = ownFields(ownValue(rows, String(index)));
      demand(identifier(row.id) && identifier(row.ownerId) && row.ownerId === expectedOwner, 'INTERNAL_ERROR');
      const scope = row.scope;
      demand(scope === 'cloud-save' || scope === 'ai-analysis', 'INTERNAL_ERROR');
      demand(!seen.has(scope) && typeof row.granted === 'boolean', 'INTERNAL_ERROR');
      const sequence = sequenceNumber(row.sequence);
      const createdAt = milliseconds(row.createdAt);
      const revokedAt = nullableMilliseconds(row.revokedAt);
      const expiresAt = nullableMilliseconds(row.expiresAt);
      // Match the frozen SQL CHECK constraints; current-time decisions belong to the service.
      demand(revokedAt === null || revokedAt >= createdAt, 'INTERNAL_ERROR');
      demand(expiresAt === null || expiresAt > createdAt, 'INTERNAL_ERROR');
      demand(!row.granted || revokedAt === null, 'INTERNAL_ERROR');
      seen.add(scope);
      consents.push(Object.freeze({ownerId: row.ownerId, scope, sequence, granted: row.granted, createdAt, revokedAt, expiresAt}));
    }
    return Object.freeze(consents);
  } catch {
    throw new DomainError('INTERNAL_ERROR');
  }
}

/** Construction performs no query; driver exceptions propagate to the common HTTP mapper. */
export function createPgConsentReader(database: QueryPort): ConsentReader {
  return Object.freeze({
    async findLatestForOwner(ownerId: string): Promise<unknown> {
      demand(identifier(ownerId), 'INTERNAL_ERROR');
      const result = await database.query(SELECT_LATEST_CONSENTS, [ownerId]);
      return storedConsents(result, ownerId);
    },
  });
}
