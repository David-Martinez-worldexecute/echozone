import type {AuthAdmissionPolicy} from './admission-types.ts';
import type {IssuedAuthSession} from './issuance-types.ts';

/** Explicit process-local login limits and session lifetime; no ambient defaults. */
export type AuthSessionLoginConfiguration = Readonly<{
  lifetimeMs: number;
  admission: AuthAdmissionPolicy;
}>;

/** The returned token is for one-time transport only, never logging or storage. */
export type AuthSessionIssuer = Readonly<{
  issue(userId: unknown, password: unknown): Promise<IssuedAuthSession>;
}>;
