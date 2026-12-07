import {Pool} from 'pg';
import {parseDatabaseConfig} from '../config/database.ts';
import type {DatabaseConfig} from '../config/database.ts';
import {DomainError} from '../core/errors.ts';
import {createPgSessionReader} from '../modules/auth/session-repository.ts';
import type {QueryPort} from '../modules/auth/session-repository.ts';
import type {AuthSessionReader} from '../modules/auth/session-types.ts';
import {createPgSessionRevoker} from '../modules/auth/revocation-repository.ts';
import {createPgSessionIssuanceRepository} from '../modules/auth/issuance-repository.ts';
import type {SessionIssuanceRepository} from '../modules/auth/issuance-types.ts';
import type {AuthSessionRevoker} from '../modules/auth/revocation-types.ts';
import {createPgConsentReader} from '../modules/consent/repository.ts';
import type {ConsentReader} from '../modules/consent/types.ts';
import {createPgUserReader} from '../modules/users/repository.ts';
import type {UserReader} from '../modules/users/types.ts';
import {createPgExpressionSessionReader} from '../modules/sessions/repository.ts';
import type {ExpressionSessionReader} from '../modules/sessions/types.ts';
import {createPgExpressionReader} from '../modules/expressions/repository.ts';
import type {ExpressionReader} from '../modules/expressions/types.ts';
import {createPgConsentTransactions} from '../modules/consent/write-repository.ts';
import type {ConsentPool, ConsentTransactions} from '../modules/consent/write-types.ts';

export type DatabasePool = QueryPort & ConsentPool & {
  end(): Promise<void>;
  on(event: 'error', listener: (error: Error) => void): unknown;
};
export type DatabasePoolOptions = Readonly<DatabaseConfig & {
  ssl: false;
  max: 5;
  connectionTimeoutMillis: 3000;
  idleTimeoutMillis: 10000;
  application_name: 'echozone-phase5';
  allowExitOnIdle: true;
}>;
export type DatabasePoolFactory = (options: DatabasePoolOptions) => DatabasePool;
export type DatabaseResources = Readonly<{
  sessionReader: AuthSessionReader;
  sessionRevoker: AuthSessionRevoker;
  sessionIssuance: SessionIssuanceRepository;
  consentReader: ConsentReader;
  userReader: UserReader;
  expressionSessionReader: ExpressionSessionReader;
  expressionReader: ExpressionReader;
  consentTransactions: ConsentTransactions;
  close(): Promise<void>;
}>;

const defaultPoolFactory: DatabasePoolFactory = options => new Pool(options);
const invalidPool: () => never = () => {throw new TypeError('Explicit database pool capability required.');};

/** Explicit, inert composition: neither construction nor close issues a query. */
export function createDatabaseResources(input: unknown, factory: DatabasePoolFactory = defaultPoolFactory): DatabaseResources {
  const config = parseDatabaseConfig(input);
  if (typeof factory !== 'function') invalidPool();
  // Password is an own non-enumerable config field. A spread would silently drop it.
  // Keep it enumerable in the private driver options: pg itself copies these options.
  const options: DatabasePoolOptions = Object.freeze({
    host: config.host,
    port: config.port,
    database: config.database,
    user: config.user,
    password: config.password,
    ssl: false,
    max: 5,
    connectionTimeoutMillis: 3000,
    idleTimeoutMillis: 10000,
    application_name: 'echozone-phase5',
    allowExitOnIdle: true,
  });
  const pool = factory(options);
  let cleanup: (() => Promise<void>) | undefined;
  let state: 'active' | 'closing' | 'closed' = 'active';
  let idleError = false;
  try {
    if (pool === null || (typeof pool !== 'object' && typeof pool !== 'function')) invalidPool();
    const end = pool.end;
    if (typeof end !== 'function') invalidPool();
    cleanup = () => end.call(pool);
    const query = pool.query, connect = pool.connect, on = pool.on;
    if (typeof query !== 'function' || typeof connect !== 'function' || typeof on !== 'function') invalidPool();
    // Idle driver errors are observed without logging or rethrowing their payload.
    on.call(pool, 'error', () => {idleError = true;});
    const active = (): void => {
      if (state !== 'active' || idleError) throw new DomainError('INTERNAL_ERROR');
    };
    const port: QueryPort & ConsentPool = Object.freeze({
      async query(text: string, values: string[]) {
        active();
        return query.call(pool, text, values);
      },
      async connect() {
        active();
        return connect.call(pool);
      },
    });
    let closePromise: Promise<void> | undefined;
    // A plain function preserves Promise identity, including synchronous end throws.
    const close = (): Promise<void> => {
      if (closePromise !== undefined) return closePromise;
      state = 'closing';
      closePromise = Promise.resolve().then(() => end.call(pool)).finally(() => {state = 'closed';});
      return closePromise;
    };
    // Already borrowed clients keep the existing transaction lease/rollback contract.
    return Object.freeze({
      sessionReader: createPgSessionReader(port),
      sessionRevoker: createPgSessionRevoker(port),
      sessionIssuance: createPgSessionIssuanceRepository(port),
      consentReader: createPgConsentReader(port),
      userReader: createPgUserReader(port),
      expressionSessionReader: createPgExpressionSessionReader(port),
      expressionReader: createPgExpressionReader(port),
      consentTransactions: createPgConsentTransactions(port),
      close,
    });
  } catch {
    // Failed capability construction has no resource handle to return. Best-effort
    // cleanup is observed once; its private failure never replaces the fixed error.
    if (cleanup !== undefined) {
      try {void Promise.resolve(cleanup()).catch(() => {});} catch {}
    }
    return invalidPool();
  }
}
