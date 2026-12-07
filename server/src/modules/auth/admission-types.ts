/** One shared process-local gate; not a per-account or distributed rate policy. */
export type AuthAdmissionPolicy = Readonly<{
  maxConcurrent: number;
  maxAttempts: number;
  windowMs: number;
  clock?: () => number;
}>;
export type AuthAdmissionGate = Readonly<{
  run<T>(work: () => T | PromiseLike<T>): Promise<T>;
}>;
