import type {FastifyInstance} from 'fastify';
import {DomainError, successEnvelope} from '../../core/errors.ts';
import {resolveBearerPrincipal} from '../auth/session-route.ts';
import type {AuthSessionReader} from '../auth/session-types.ts';
import {expressionSessionSchema} from './schema.ts';
import {parseExpressionSessionId, readExpressionSession} from './service.ts';
import type {ExpressionSessionReader} from './types.ts';

export function registerExpressionSessionRoute(app: FastifyInstance, sessionReader: AuthSessionReader, reader: ExpressionSessionReader, clock: () => number): void {
  app.get<{Params: {sessionId: string}}>('/api/v1/sessions/:sessionId', {schema: expressionSessionSchema}, async request => {
    // GET is bodyless in Fastify: inspect framing even when no body was parsed.
    if (request.body !== undefined || request.headers['transfer-encoding'] !== undefined || (request.headers['content-length'] !== undefined && request.headers['content-length'] !== '0')) throw new DomainError('INPUT_INVALID');
    const sessionId = parseExpressionSessionId(request.params.sessionId);
    const header = request.headers.authorization;
    const actor = await resolveBearerPrincipal(header, sessionReader, clock);
    const view = await readExpressionSession(actor, sessionId, reader, clock, () => resolveBearerPrincipal(header, sessionReader, clock));
    return successEnvelope(view, request.id);
  });
}
