import {createHash, randomBytes} from 'node:crypto';
import {DomainError} from '../../core/errors.ts';

const TOKEN_BYTES = 32;
const TOKEN_CHARACTERS = 43;

/** Hash only canonical opaque tokens. No trim, Unicode normalization or padding.
 * The digest is SHA-256 of the UTF-8 token representation, never the raw token.
 */
export function digestSessionToken(token: unknown): string {
  if (typeof token !== 'string' || token.length !== TOKEN_CHARACTERS || !/^[A-Za-z0-9_-]+$/.test(token)) {
    throw new DomainError('AUTH_REQUIRED');
  }
  const decoded = Buffer.from(token, 'base64url');
  try {
    if (decoded.length !== TOKEN_BYTES || decoded.toString('base64url') !== token) {
      throw new DomainError('AUTH_REQUIRED');
    }
    return createHash('sha256').update(token, 'utf8').digest('hex');
  } finally {
    decoded.fill(0);
  }
}

/** The caller receives the secret once for transport; persist only tokenDigest.
 * This module performs no storage, logging, cookie handling or lifetime decision.
 */
export function createSessionToken(): Readonly<{token: string; tokenDigest: string}> {
  const bytes = randomBytes(TOKEN_BYTES);
  try {
    const token = bytes.toString('base64url');
    return Object.freeze({token, tokenDigest: digestSessionToken(token)});
  } finally {
    bytes.fill(0);
  }
}
