import Fastify from 'fastify';
import {randomUUID} from 'node:crypto';
import {installHttpErrors} from './core/http-errors.ts';
import {successEnvelope} from './core/errors.ts';
import {registerSessionRoute} from './modules/auth/session-route.ts';
import {healthSchema} from './modules/auth/session-schema.ts';
import {registerSessionRevocationRoute} from './modules/auth/revocation-route.ts';
import {registerSessionLoginRoute} from './modules/auth/login-route.ts';
import type {AuthSessionIssuer} from './modules/auth/login-types.ts';
export {createAuthSessionIssuer} from './modules/auth/login-service.ts';
import type {AuthSessionRevoker} from './modules/auth/revocation-types.ts';
import type {AuthSessionReader} from './modules/auth/session-types.ts';

import {registerConsentRoute} from './modules/consent/route.ts';
import type {ConsentReader} from './modules/consent/types.ts';
import {registerSelfUserRoute} from './modules/users/route.ts';
import type {UserReader} from './modules/users/types.ts';
import {registerExpressionSessionRoute} from './modules/sessions/route.ts';
import type {ExpressionSessionReader} from './modules/sessions/types.ts';
import {registerExpressionRoute} from './modules/expressions/route.ts';
import type {ExpressionReader} from './modules/expressions/types.ts';
import {registerConsentWriteRoute} from './modules/consent/write-route.ts';
import type {ConsentTransactions} from './modules/consent/write-types.ts';

export type ApplicationOptions = Readonly<{sessionReader: AuthSessionReader; consentReader?: ConsentReader; consentTransactions?: ConsentTransactions; sessionRevoker?: AuthSessionRevoker; sessionIssuer?: AuthSessionIssuer; userReader?: UserReader; expressionSessionReader?: ExpressionSessionReader; expressionReader?: ExpressionReader; clock?: () => number}>;

/** Real Fastify composition. No ambient credentials, fake repository or listen().
 * Liveness is independent of database readiness. Deployment/persistence follows
 * only after database integration has its own verification.
 */
export function createApplication(options: ApplicationOptions) {
  if (!options || !options.sessionReader || typeof options.sessionReader.findByTokenDigest !== 'function' || (options.clock !== undefined && typeof options.clock !== 'function')) throw new TypeError('Explicit server session reader required.');
  if (options.consentReader !== undefined && (!options.consentReader || typeof options.consentReader.findLatestForOwner !== 'function')) throw new TypeError('Explicit server consent reader required.');
  if (options.consentTransactions !== undefined && (!options.consentTransactions || typeof options.consentTransactions.withTransaction !== 'function')) throw new TypeError('Explicit server consent transactions required.');
  if (options.sessionRevoker !== undefined && (!options.sessionRevoker || typeof options.sessionRevoker.revokeCurrent !== 'function')) throw new TypeError('Explicit server session revoker required.');
  if (options.sessionIssuer !== undefined && (!options.sessionIssuer || typeof Object.getOwnPropertyDescriptor(options.sessionIssuer,'issue')?.value !== 'function')) throw new TypeError('Explicit server session issuer required.');
  if (options.userReader !== undefined && (!options.userReader || typeof Object.getOwnPropertyDescriptor(options.userReader,'findByUserId')?.value !== 'function')) throw new TypeError('Explicit server user reader required.');
  if (options.expressionSessionReader !== undefined && (!options.expressionSessionReader || typeof Object.getOwnPropertyDescriptor(options.expressionSessionReader,'findForOwner')?.value !== 'function')) throw new TypeError('Explicit expression session reader required.');
  if (options.expressionReader !== undefined && (!options.expressionReader || typeof Object.getOwnPropertyDescriptor(options.expressionReader,'findForOwner')?.value !== 'function')) throw new TypeError('Explicit expression reader required.');
  const app = Fastify({
    logger:false, disableRequestLogging:true, trustProxy:false,
    requestIdHeader:false, genReqId:() => 'req_'+randomUUID(),
    bodyLimit:16384, requestTimeout:10000, exposeHeadRoutes:false,
    ajv:{customOptions:{removeAdditional:false,coerceTypes:false,useDefaults:false,allErrors:false}},
    // Router-level failures precede onRequest and ordinary error handlers.
    frameworkErrors:(error, request, reply: import('fastify').FastifyReply) => {
      const badUrl = error.code === 'FST_ERR_BAD_URL';
      const tooLong = error.code === 'FST_ERR_MAX_PARAM_LENGTH';
      return reply.header('cache-control','no-store').header('pragma','no-cache').header('x-content-type-options','nosniff').header('x-request-id',request.id)
        .code(badUrl ? 400 : tooLong ? 422 : 500).send({success:false,data:null,error:{code:badUrl?'BAD_REQUEST':tooLong?'INPUT_INVALID':'INTERNAL_ERROR',message:badUrl?'请求地址有误。':tooLong?'请求数据不完整。':'服务暂时未完成请求。'},requestId:request.id});
    },
  });
  installHttpErrors(app);
  app.addHook('onRequest', async (request, reply) => {
    reply.header('cache-control','no-store').header('pragma','no-cache').header('x-content-type-options','nosniff').header('x-request-id',request.id);
  });
  app.get('/api/v1/health', {schema:healthSchema}, async request => successEnvelope({liveness:'ok',database:'not-checked'}, request.id));
  registerSessionRoute(app, options.sessionReader, options.clock ?? Date.now);
  if (options.consentReader !== undefined) registerConsentRoute(app, options.sessionReader, options.consentReader, options.clock ?? Date.now);
  if (options.consentTransactions !== undefined) registerConsentWriteRoute(app, options.sessionReader, options.consentTransactions, options.clock ?? Date.now);
  if (options.sessionRevoker !== undefined) registerSessionRevocationRoute(app, options.sessionReader, options.sessionRevoker, options.clock ?? Date.now);
  if (options.sessionIssuer !== undefined) registerSessionLoginRoute(app, options.sessionIssuer);
  if (options.userReader !== undefined) registerSelfUserRoute(app,options.sessionReader,options.userReader,options.clock ?? Date.now);
  if (options.expressionSessionReader !== undefined) registerExpressionSessionRoute(app,options.sessionReader,options.expressionSessionReader,options.clock ?? Date.now);
  if (options.expressionReader !== undefined) registerExpressionRoute(app,options.sessionReader,options.expressionReader,options.clock ?? Date.now);
  return app;
}
