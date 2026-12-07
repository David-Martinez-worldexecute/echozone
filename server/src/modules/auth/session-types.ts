import type {Principal} from '../../core/contracts.ts';

/** A database adapter must explicitly normalize timestamps to integer milliseconds.
 * This is a read contract, not an implemented repository or an HTTP session.
 */
export type StoredAuthSession = Readonly<{
  id: string;
  ownerId: string;
  tokenDigest: string;
  createdAt: number;
  expiresAt: number;
  revokedAt: number | null;
  owner: Readonly<{id: string; disabledAt: number | null}>;
}>;

/** Inject only a server-controlled adapter. Never accept this object from a request.
 * The result remains unknown so the authentication boundary validates it at runtime.
 */
export type AuthSessionReader = Readonly<{
  findByTokenDigest(tokenDigest: string): Promise<unknown>;
}>;

export type AuthenticatedSession = Principal;
