/** Internal session issuance only. User-name resolution and login HTTP are separate. */
export type AuthCredential = Readonly<{id: string; passwordHash: string; disabledAt: number | null}>;
export type SessionIssueRecord = Readonly<{
  id: string; ownerId: string; tokenDigest: string; createdAt: number; expiresAt: number;
}>;
export type SessionIssuanceRepository = Readonly<{
  findCredentialByUserId(userId: string): Promise<unknown>;
  appendIfCredentialMatches(record: SessionIssueRecord, expectedPasswordHash: string): Promise<boolean>;
}>;
export type SessionIssueOptions = Readonly<{
  lifetimeMs: number;
  clock?: () => number;
  makeId?: () => string;
  makeToken?: () => Readonly<{token: string; tokenDigest: string}>;
  verify?: (password: unknown, encoded: unknown) => Promise<boolean>;
}>;
/** token is a one-time transport secret; never send this object to logs or persistence. */
export type IssuedAuthSession = Readonly<{userId: string; sessionId: string; token: string; expiresAt: string}>;
