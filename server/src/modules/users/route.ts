import type {FastifyInstance} from 'fastify';
import type {AuthSessionReader} from '../auth/session-types.ts';
import {resolveBearerPrincipal} from '../auth/session-route.ts';
import {DomainError,successEnvelope} from '../../core/errors.ts';
import {selfUserSchema} from './schema.ts';
import {readSelfUser} from './service.ts';
import type {UserReader} from './types.ts';
export function registerSelfUserRoute(app: FastifyInstance,sessions: AuthSessionReader,reader: UserReader,clock: ()=>number): void {
  app.get('/api/v1/users/me',{schema:selfUserSchema},async request=>{
    // Fastify treats GET as bodyless: reject body framing even when body was not parsed.
    if(request.body!==undefined || request.headers['transfer-encoding']!==undefined || (request.headers['content-length']!==undefined && request.headers['content-length']!=='0'))throw new DomainError('INPUT_INVALID');
    const header=request.headers.authorization;
    const actor=await resolveBearerPrincipal(header,sessions,clock);
    const view=await readSelfUser(actor,reader,clock,()=>resolveBearerPrincipal(header,sessions,clock));
    return successEnvelope(view,request.id);
  });
}
