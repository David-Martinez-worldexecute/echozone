import type {FastifyInstance} from 'fastify';
import {DomainError, successEnvelope} from '../../core/errors.ts';
import {resolveBearerPrincipal} from '../auth/session-route.ts';
import type {AuthSessionReader} from '../auth/session-types.ts';
import {expressionSchema} from './schema.ts';
import {parseExpressionId, readExpression} from './service.ts';
import type {ExpressionReader} from './types.ts';

export function registerExpressionRoute(app: FastifyInstance, sessionReader: AuthSessionReader, reader: ExpressionReader, clock: () => number): void {
  app.get<{Params: {expressionId: string}}>('/api/v1/expressions/:expressionId', {schema: expressionSchema}, async request => {
    // Fastify GET is bodyless, so also reject nonempty or ambiguous framing.
    if (request.body !== undefined || request.headers['transfer-encoding'] !== undefined || (request.headers['content-length'] !== undefined && request.headers['content-length'] !== '0')) throw new DomainError('INPUT_INVALID');
    const expressionId = parseExpressionId(request.params.expressionId);
    const header = request.headers.authorization;
    const actor = await resolveBearerPrincipal(header, sessionReader, clock);
    const view = await readExpression(actor, expressionId, reader, clock, () => resolveBearerPrincipal(header, sessionReader, clock));
    return successEnvelope(view, request.id);
  });
}
