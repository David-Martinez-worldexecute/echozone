import type {Principal} from '../../core/contracts.ts';

/** Expression containers in sessions, distinct from credentials in auth_sessions. */
export type StoredExpressionSession = Readonly<{sessionId: string; ownerId: string; createdAt: number}>;
export type ExpressionSessionReader = Readonly<{findForOwner(sessionId: string, ownerId: string): Promise<unknown>}>;
export type ExpressionSessionView = Readonly<{sessionId: string; createdAt: string}>;
export type RevalidateExpressionPrincipal = () => Promise<Principal>;
