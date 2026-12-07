import type {FastifyInstance} from 'fastify';
import type {AuthSessionReader} from '../auth/session-types.ts';
import {resolveBearerPrincipal} from '../auth/session-route.ts';
import {successEnvelope} from '../../core/errors.ts';
import {consentSchema} from './schema.ts';
import {readConsentStatus} from './service.ts';
import type {ConsentReader} from './types.ts';
/** Explicitly supplied read adapter only. This route changes no authorization. */
export function registerConsentRoute(app: FastifyInstance, sessions: AuthSessionReader, reader: ConsentReader, clock: () => number): void {
  app.get('/api/v1/consent',{schema:consentSchema},async request=>{
    const header=request.headers.authorization;
    const actor=await resolveBearerPrincipal(header,sessions,clock);
    const result=await readConsentStatus(actor,reader,clock,()=>resolveBearerPrincipal(header,sessions,clock));
    return successEnvelope(result,request.id);
  });
}
