import type {FastifyInstance} from 'fastify';
import type {AuthSessionReader} from '../auth/session-types.ts';
import {resolveBearerPrincipal} from '../auth/session-route.ts';
import {successEnvelope} from '../../core/errors.ts';
import {changeConsent} from './write-service.ts';
import {consentWriteSchema} from './write-schema.ts';
import type {ConsentTransactions} from './write-types.ts';

/** Only explicit server transaction composition enables this mutation. */
export function registerConsentWriteRoute(
  app: FastifyInstance, sessions: AuthSessionReader,
  transactions: ConsentTransactions, clock: () => number,
): void {
  app.put('/api/v1/consent',{schema:consentWriteSchema},async request=>{
    const header=request.headers.authorization;
    const actor=await resolveBearerPrincipal(header,sessions,clock);
    const result=await changeConsent(actor,header?.slice(7),request.body,transactions,clock);
    return successEnvelope(result,request.id);
  });
}
