import type {FastifyInstance} from 'fastify';
import {DomainError, successEnvelope} from '../../core/errors.ts';
import {resolveSessionPrincipal} from './session-principal.ts';
import type {AuthSessionReader} from './session-types.ts';
import {sessionSchema} from './session-schema.ts';

/** Shared strict Bearer parsing. Cookies and caller-supplied principals are ignored. */
export async function resolveBearerPrincipal(authorization: unknown, reader: AuthSessionReader, clock: () => number) {
  if (typeof authorization !== 'string' || !/^Bearer [A-Za-z0-9_-]{43}$/.test(authorization)) throw new DomainError('AUTH_REQUIRED');
  return resolveSessionPrincipal(authorization.slice(7), reader, clock);
}

/** The reader is supplied by server composition, never from HTTP input. */
export function registerSessionRoute(app: FastifyInstance, reader: AuthSessionReader, clock: () => number): void {
  app.get('/api/v1/auth/session', {schema:sessionSchema}, async request => {
    const principal = await resolveBearerPrincipal(request.headers.authorization, reader, clock);
    return successEnvelope({userId:principal.userId, sessionId:principal.sessionId}, request.id);
  });
}
