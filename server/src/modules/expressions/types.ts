import type {Principal} from '../../core/contracts.ts';

/** Original expression data, separate from auth credentials and AI analysis. */
export type StoredExpression = Readonly<{expressionId: string; ownerId: string; sessionId: string; content: string; createdAt: number}>;
export type ExpressionReader = Readonly<{findForOwner(expressionId: string, ownerId: string): Promise<unknown>}>;
export type ExpressionView = Readonly<{expressionId: string; sessionId: string; content: string; createdAt: string}>;
export type RevalidateExpressionPrincipal = () => Promise<Principal>;
