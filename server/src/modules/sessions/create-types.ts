import type {Principal} from '../../core/contracts.ts';
import type {AuthSessionReader} from '../auth/session-types.ts';
import type {ConsentReader} from '../consent/types.ts';

/** Explicit cloud saving only. Identity, content, ID and time are server-owned. */
export type ExpressionSessionCreation = Readonly<{
  cloudSave: true;
  expectedConsentSequence: number;
}>;

export type ExpressionSessionCreationRecord = Readonly<{
  sessionId: string;
  ownerId: string;
  createdAt: number;
}>;

export type ExpressionSessionCreationTransaction = Readonly<{
  lockIdentity(actor: Principal, tokenDigest: string): Promise<void>;
  sessionReader: AuthSessionReader;
  consentReader: ConsentReader;
  insert(record: ExpressionSessionCreationRecord): Promise<unknown>;
}>;

/** A future adapter must share owner/auth-session lock order with consent and
 * revocation writes. This port alone establishes no database atomicity. Commit
 * errors propagate without retry, and the work callback is admitted once only.
 */
export type ExpressionSessionCreationTransactions = Readonly<{
  withTransaction<T>(work: (tx: ExpressionSessionCreationTransaction) => Promise<T>): Promise<T>;
}>;
