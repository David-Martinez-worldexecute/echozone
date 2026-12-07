import {DomainError, demand, identifier} from '../../core/errors.ts';
import type {AuthCredential, SessionIssuanceRepository, SessionIssueRecord} from './issuance-types.ts';
import type {QueryPort} from './session-repository.ts';

const SELECT_CREDENTIAL = 'SELECT id AS "id", password_hash AS "passwordHash", disabled_at AS "disabledAt" FROM users WHERE id=$1 LIMIT 2';
// One statement checks its credential snapshot; later account changes are separate operations.
const APPEND_SESSION = 'INSERT INTO auth_sessions (id,owner_id,token_digest,created_at,expires_at,revoked_at) SELECT $1,u.id,$3,$4::timestamptz,$5::timestamptz,NULL FROM users AS u WHERE u.id=$2 AND u.password_hash=$6 AND u.disabled_at IS NULL RETURNING id AS "id",owner_id AS "ownerId",token_digest AS "tokenDigest",created_at AS "createdAt",expires_at AS "expiresAt",revoked_at AS "revokedAt"';
const CREDENTIAL_FIELDS = ['id', 'passwordHash', 'disabledAt'] as const;
const RECORD_FIELDS = ['id', 'ownerId', 'tokenDigest', 'createdAt', 'expiresAt'] as const;
const RETURNED_FIELDS = [...RECORD_FIELDS, 'revokedAt'] as const;
const MAX_DATE = 8640000000000000;

function validDigest(value: unknown): value is string {
  return typeof value === 'string' && /^[a-f0-9]{64}$/.test(value) && value.length === 64;
}

function validHash(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= 512;
}

function validTime(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && Math.abs(value) <= MAX_DATE;
}

/** Exact plain own data only; no field accessor is evaluated. */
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

/** pg QueryResult may be a class instance; rows and its first item are own data. */
function singleRow(result: unknown): unknown {
  demand(result !== null && typeof result === 'object' && !Array.isArray(result), 'INTERNAL_ERROR');
  const property = Object.getOwnPropertyDescriptor(result, 'rows');
  demand(property && Object.prototype.hasOwnProperty.call(property, 'value'), 'INTERNAL_ERROR');
  const rows: unknown = property.value;
  demand(Array.isArray(rows), 'INTERNAL_ERROR');
  const length = Object.getOwnPropertyDescriptor(rows, 'length');
  demand(length && Object.prototype.hasOwnProperty.call(length, 'value'), 'INTERNAL_ERROR');
  demand(length.value === 0 || length.value === 1, 'INTERNAL_ERROR');
  if (length.value === 0) return null;
  const first = Object.getOwnPropertyDescriptor(rows, '0');
  demand(first && Object.prototype.hasOwnProperty.call(first, 'value') && first.value !== null, 'INTERNAL_ERROR');
  return first.value;
}

/** Use Date's internal timestamp, never an instance's getTime/valueOf override. */
function milliseconds(value: unknown): number {
  demand(value instanceof Date, 'INTERNAL_ERROR');
  const result = Date.prototype.getTime.call(value);
  demand(validTime(result), 'INTERNAL_ERROR');
  return result;
}

function credential(result: unknown, userId: string): AuthCredential | null {
  try {
    const first = singleRow(result);
    if (first === null) return null;
    const row = ownFields(first, CREDENTIAL_FIELDS);
    demand(identifier(row.id) && row.id === userId && validHash(row.passwordHash), 'INTERNAL_ERROR');
    const value = {
      id: row.id,
      passwordHash: row.passwordHash,
      disabledAt: row.disabledAt === null ? null : milliseconds(row.disabledAt),
    };
    Object.defineProperty(value, 'passwordHash', {enumerable: false});
    return Object.freeze(value);
  } catch {
    throw new DomainError('INTERNAL_ERROR');
  }
}

function prepare(record: unknown, expectedPasswordHash: unknown): Readonly<{
  record: SessionIssueRecord; passwordHash: string; created: string; expires: string;
}> {
  try {
    const row = ownFields(record, RECORD_FIELDS);
    demand(identifier(row.id) && identifier(row.ownerId) && validDigest(row.tokenDigest), 'INTERNAL_ERROR');
    demand(validTime(row.createdAt) && validTime(row.expiresAt) && row.expiresAt > row.createdAt, 'INTERNAL_ERROR');
    demand(validHash(expectedPasswordHash), 'INTERNAL_ERROR');
    const captured = Object.freeze({
      id: row.id, ownerId: row.ownerId, tokenDigest: row.tokenDigest,
      createdAt: row.createdAt, expiresAt: row.expiresAt,
    });
    return {
      record: captured, passwordHash: expectedPasswordHash,
      created: new Date(captured.createdAt).toISOString(),
      expires: new Date(captured.expiresAt).toISOString(),
    };
  } catch {
    throw new DomainError('INTERNAL_ERROR');
  }
}

function appended(result: unknown, record: SessionIssueRecord): boolean {
  try {
    const first = singleRow(result);
    if (first === null) return false;
    const row = ownFields(first, RETURNED_FIELDS);
    demand(row.id === record.id && row.ownerId === record.ownerId && row.tokenDigest === record.tokenDigest, 'INTERNAL_ERROR');
    demand(milliseconds(row.createdAt) === record.createdAt && milliseconds(row.expiresAt) === record.expiresAt, 'INTERNAL_ERROR');
    demand(row.revokedAt === null, 'INTERNAL_ERROR');
    return true;
  } catch {
    throw new DomainError('INTERNAL_ERROR');
  }
}

/** Inert injected capability. Query failures propagate unchanged, with no retry or connection. */
export function createPgSessionIssuanceRepository(database: QueryPort): SessionIssuanceRepository {
  return Object.freeze({
    async findCredentialByUserId(userId: string): Promise<AuthCredential | null> {
      demand(identifier(userId), 'INTERNAL_ERROR');
      const result = await database.query(SELECT_CREDENTIAL, [userId]);
      return credential(result, userId);
    },
    async appendIfCredentialMatches(record: SessionIssueRecord, expectedPasswordHash: string): Promise<boolean> {
      const prepared = prepare(record, expectedPasswordHash);
      const value = prepared.record;
      const result = await database.query(APPEND_SESSION, [
        value.id, value.ownerId, value.tokenDigest, prepared.created, prepared.expires, prepared.passwordHash,
      ]);
      return appended(result, value);
    },
  });
}
