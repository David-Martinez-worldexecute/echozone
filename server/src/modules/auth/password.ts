import {randomBytes, scrypt, timingSafeEqual} from 'node:crypto';
import {DomainError} from '../../core/errors.ts';

const OPTIONS = Object.freeze({N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024});
const SALT_BYTES = 16;
const KEY_BYTES = 32;
// v1-utf16le preserves every input UTF-16 code unit, including lone surrogates.
// The encoding is part of the version; passwords are never trimmed or normalized.
const PREFIX = '$scrypt$v1-utf16le$N=32768,r=8,p=3,maxmem=67108864$';
const SALT_CHARS = 22;
const KEY_CHARS = 43;
const ENCODED_LENGTH = PREFIX.length + SALT_CHARS + 1 + KEY_CHARS;

function passwordValid(value: unknown): value is string {
  return typeof value === 'string' && value.length >= 8 && value.length <= 1024;
}

function derive(password: string, salt: Buffer): Promise<Buffer> {
  const bytes = Buffer.from(password, 'utf16le');
  return new Promise((resolve, reject) => {
    try {
      scrypt(bytes, salt, KEY_BYTES, OPTIONS, (error, key) => {
        bytes.fill(0);
        if (error) reject(error);
        else resolve(key);
      });
    } catch (error) {
      bytes.fill(0);
      reject(error);
    }
  });
}

function decodeCanonical(value: string, byteLength: number): Buffer | null {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) return null;
  const bytes = Buffer.from(value, 'base64url');
  return bytes.length === byteLength && bytes.toString('base64url') === value ? bytes : null;
}

export async function hashPassword(password: unknown): Promise<string> {
  if (!passwordValid(password)) throw new DomainError('INPUT_INVALID');
  const salt = randomBytes(SALT_BYTES);
  const key = await derive(password, salt);
  try {
    return `${PREFIX}${salt.toString('base64url')}$${key.toString('base64url')}`;
  } finally {
    key.fill(0);
  }
}

export async function verifyPassword(password: unknown, encoded: unknown): Promise<boolean> {
  if (!passwordValid(password) || typeof encoded !== 'string' || encoded.length !== ENCODED_LENGTH) return false;
  // Reject the entire non-whitelisted header before decoding or invoking the KDF.
  // No cost parameter is parsed from untrusted text or passed through to scrypt.
  if (!encoded.startsWith(PREFIX) || encoded[PREFIX.length + SALT_CHARS] !== '$') return false;
  const salt = decodeCanonical(encoded.slice(PREFIX.length, PREFIX.length + SALT_CHARS), SALT_BYTES);
  const expected = decodeCanonical(encoded.slice(PREFIX.length + SALT_CHARS + 1), KEY_BYTES);
  if (!salt || !expected) return false;
  try {
    const actual = await derive(password, salt);
    try {
      return timingSafeEqual(actual, expected);
    } finally {
      actual.fill(0);
    }
  } catch {
    return false;
  }
}
