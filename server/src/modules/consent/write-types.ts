import type {Principal} from '../../core/contracts.ts';
import type {AuthSessionReader} from '../auth/session-types.ts';
import type {QueryPort} from '../auth/session-repository.ts';
import type {ConsentReader, ConsentScope, StoredConsent} from './types.ts';
export type ConsentChange = Readonly<{scope: ConsentScope; granted: boolean; expectedSequence: number}>;
export type ConsentAppend = StoredConsent & Readonly<{id: string; expiresAt: null}>;
export type ConsentWriteTransaction = Readonly<{
  lockIdentity(actor: Principal, tokenDigest: string): Promise<void>;
  sessionReader: AuthSessionReader;
  consentReader: ConsentReader;
  append(record: ConsentAppend): Promise<void>;
}>;
export type ConsentTransactions = Readonly<{withTransaction<T>(work: (transaction: ConsentWriteTransaction) => Promise<T>): Promise<T>}>;
export type ConsentClient = QueryPort & {release(error?: Error): void};
export type ConsentPool = Readonly<{connect(): Promise<ConsentClient>}>;
