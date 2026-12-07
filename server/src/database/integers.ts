import {demand} from '../core/errors.ts';

// Storage adapters use bigint; the existing domain and JSON use safe number values.
// Validate in the original representation before converting. Never coerce driver data.
const MAX_DATABASE_INTEGER = 9007199254740991n;

function toDatabase(value: unknown, minimum: number): bigint {
  demand(typeof value === 'number' && Number.isSafeInteger(value) && value >= minimum);
  return BigInt(value);
}

function fromDatabase(value: unknown, minimum: bigint): number {
  demand(typeof value === 'bigint' && value >= minimum && value <= MAX_DATABASE_INTEGER, 'INTERNAL_ERROR');
  return Number(value);
}

/** Nonnegative analysis versions retain the entire existing domain range. */
export function toDatabaseAnalysisVersion(value: unknown): bigint {
  return toDatabase(value, 0);
}

export function fromDatabaseAnalysisVersion(value: unknown): number {
  return fromDatabase(value, 0n);
}

/** Consent and confirmation sequences are positive, independently scoped integers. */
export function toDatabaseSequence(value: unknown): bigint {
  return toDatabase(value, 1);
}

export function fromDatabaseSequence(value: unknown): number {
  return fromDatabase(value, 1n);
}
