import type {FastifyInstance} from 'fastify';
import {createApplication,createAuthSessionIssuer} from './app.ts';
import type {AuthSessionLoginConfiguration} from './modules/auth/login-types.ts';
import {createDatabaseResources} from './database/client.ts';
import type {DatabasePoolFactory} from './database/client.ts';
export type DatabaseCompositionOptions = Readonly<{poolFactory?: DatabasePoolFactory; clock?: () => number; sessionLogin?: AuthSessionLoginConfiguration}>;

/** Compose real adapters and Fastify, without listen(), SQL probes or ambient configuration. */
export async function createPostgresApplication(config: unknown, options: DatabaseCompositionOptions = {}): Promise<FastifyInstance> {
  let poolFactory: DatabasePoolFactory | undefined;
  let clock: (() => number) | undefined;
  let sessionLogin: AuthSessionLoginConfiguration | undefined;
  try {
    if (!options || typeof options !== 'object' || Array.isArray(options)) throw new Error();
    const prototype = Object.getPrototypeOf(options);
    if (prototype !== Object.prototype && prototype !== null) throw new Error();
    for (const key of Reflect.ownKeys(options)) {
      const descriptor = Object.getOwnPropertyDescriptor(options, key);
      if ((key !== 'poolFactory' && key !== 'clock' && key !== 'sessionLogin') || !descriptor || !Object.hasOwn(descriptor,'value')) throw new Error();
      if (key === 'sessionLogin') {sessionLogin=descriptor.value;continue;}
      if (descriptor.value !== undefined && typeof descriptor.value !== 'function') throw new Error();
      if (key === 'poolFactory') poolFactory = descriptor.value;
      else clock = descriptor.value;
    }
  } catch { throw new TypeError('Explicit database composition options required.'); }
  const resources = createDatabaseResources(config, poolFactory);
  try {
    const sessionIssuer = sessionLogin === undefined ? undefined : createAuthSessionIssuer(resources.sessionIssuance,sessionLogin,clock ?? Date.now);
    const app = createApplication({sessionReader:resources.sessionReader,userReader:resources.userReader,expressionSessionReader:resources.expressionSessionReader,expressionReader:resources.expressionReader,consentReader:resources.consentReader,consentTransactions:resources.consentTransactions,sessionRevoker:resources.sessionRevoker,sessionIssuer,clock});
    app.addHook('onClose', async () => { await resources.close(); });
    await app.ready();
    return app;
  } catch (error) {
    try { await resources.close(); } catch { /* Preserve the original composition failure. */ }
    throw error;
  }
}
