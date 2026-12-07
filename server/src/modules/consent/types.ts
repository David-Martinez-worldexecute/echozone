import type {Principal} from '../../core/contracts.ts';
export type ConsentScope = 'cloud-save' | 'ai-analysis';
export type StoredConsent = Readonly<{ownerId: string; scope: ConsentScope; sequence: number; granted: boolean; createdAt: number; revokedAt: number | null; expiresAt: number | null}>;
/** The server supplies this reader. No identity or database object comes from HTTP input. */
export type ConsentReader = Readonly<{findLatestForOwner(ownerId: string): Promise<unknown>}>;
export type ConsentView = Readonly<{scope: ConsentScope; granted: boolean; status: 'not-granted' | 'granted' | 'revoked' | 'expired'; sequence: number | null; expiresAt: string | null}>;
export type ConsentStatus = Readonly<{consents: readonly ConsentView[]}>;
export type RevalidatePrincipal = () => Promise<Principal>;
