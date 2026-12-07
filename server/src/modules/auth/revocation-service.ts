import {demand, requirePrincipal} from '../../core/errors.ts';
import {digestSessionToken} from './session-token.ts';
import type {AuthSessionRevoker, SessionRevocation} from './revocation-types.ts';

/** Soft revoke exactly the authenticated session. No retries or in-flight cancellation. */
export async function revokeCurrentSession(
  principal: unknown, token: unknown, revoker: AuthSessionRevoker, clock: () => number = Date.now,
): Promise<SessionRevocation> {
  const actor = Object.freeze(requirePrincipal(principal));
  const digest = digestSessionToken(token);
  demand(revoker && typeof revoker.revokeCurrent === 'function' && typeof clock === 'function', 'INTERNAL_ERROR');
  const at = clock();
  demand(Number.isSafeInteger(at) && Math.abs(at) <= 8640000000000000, 'INTERNAL_ERROR');
  const changed = await revoker.revokeCurrent(actor, digest, at);
  demand(typeof changed === 'boolean', 'INTERNAL_ERROR');
  demand(changed, 'AUTH_REQUIRED');
  return Object.freeze({revoked: true});
}
