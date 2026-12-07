import type {FastifyInstance} from 'fastify';
import {demand, successEnvelope} from '../../core/errors.ts';
import {resolveBearerPrincipal} from './session-route.ts';
import {revokeCurrentSession} from './revocation-service.ts';
import {sessionRevocationSchema} from './revocation-schema.ts';
import type {AuthSessionReader} from './session-types.ts';
import type {AuthSessionRevoker} from './revocation-types.ts';

export function registerSessionRevocationRoute(
  app: FastifyInstance, sessions: AuthSessionReader, revoker: AuthSessionRevoker, clock: () => number,
): void {
  app.delete('/api/v1/auth/session', {schema:sessionRevocationSchema}, async request => {
    demand(request.body === undefined);
    const authorization = request.headers.authorization;
    const actor = await resolveBearerPrincipal(authorization, sessions, clock);
    const result = await revokeCurrentSession(actor, authorization?.slice(7), revoker, clock);
    return successEnvelope(result, request.id);
  });
}
