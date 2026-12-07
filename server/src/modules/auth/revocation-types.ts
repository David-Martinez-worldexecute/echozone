import type {Principal} from '../../core/contracts.ts';

/** Server identity only; callers never select the session through HTTP input. */
export type AuthSessionRevoker = Readonly<{
  revokeCurrent(principal: Principal, tokenDigest: string, at: number): Promise<boolean>;
}>;
export type SessionRevocation = Readonly<{revoked: true}>;
