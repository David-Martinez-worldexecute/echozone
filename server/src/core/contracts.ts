/* Shared server domain contracts. No network, database, logging or ambient identity. */
export type Principal = Readonly<{kind: 'authenticated'; userId: string; sessionId: string}>;
export type Source = Readonly<{id: string; ownerId: string; text: string}>;
export type Evidence = Readonly<{sourceId: string; start: number; end: number; quote: string}>;
export type CloudConsent = Readonly<{ownerId: string; sequence: number; scope: 'cloud-save' | 'ai-analysis'; decision: 'granted' | 'revoked'; expiresAt: string | null}>;
export type ReflectionNode = Readonly<{id: string; type: 'fact' | 'feeling' | 'hypothesis'; text: string; evidence: Evidence; superseded?: boolean}>;
export type Reflection = Readonly<{id: string; ownerId: string; version: number; source: Source; nodes: readonly ReflectionNode[]}>;
export type Confirmation = Readonly<{nodeId: string; reflectionVersion: number; decision: 'accept' | 'partially_accept' | 'reject'; revision: string | null}>;
export type MirrorProjection = Readonly<{
  reflectionId: string; reflectionVersion: number; ownerId: string; source: Source;
  confirmed: readonly Readonly<{nodeId: string; originalType: ReflectionNode['type']; proposedText: string; userRevision: string | null; acceptedText: string; evidence: Evidence}>[];
}>;
export type ApiEnvelope<T> = {success: true; data: T; error: null; requestId: string} | {success: false; data: null; error: {code: string; message: string}; requestId: string};
