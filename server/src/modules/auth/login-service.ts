import {createAuthAdmissionGate} from './admission.ts';
import {issueAuthSession} from './issuance-service.ts';
import type {SessionIssuanceRepository, SessionIssueRecord} from './issuance-types.ts';
import type {AuthSessionIssuer} from './login-types.ts';

const invalidConfiguration: () => never = () => {
  throw new TypeError('Explicit session login configuration required.');
};

function plainObject(input: unknown): input is object {
  if (input === null || typeof input !== 'object' || Array.isArray(input)) return false;
  const prototype = Object.getPrototypeOf(input);
  return prototype === Object.prototype || prototype === null;
}

/** Read descriptors, never values through accessors. The caller catches proxy failures. */
function ownData(input: object, key: string): unknown {
  const property = Object.getOwnPropertyDescriptor(input, key);
  if (!property || !Object.hasOwn(property, 'value')) return invalidConfiguration();
  return property.value;
}

function captureRepository(repository: SessionIssuanceRepository): SessionIssuanceRepository {
  if (!plainObject(repository)) return invalidConfiguration();
  const find = ownData(repository, 'findCredentialByUserId');
  const append = ownData(repository, 'appendIfCredentialMatches');
  if (typeof find !== 'function' || typeof append !== 'function') return invalidConfiguration();
  // Keep both method identities and their original receiver across subsequent mutation.
  return Object.freeze({
    findCredentialByUserId(userId: string): Promise<unknown> {
      return Reflect.apply(find, repository, [userId]) as Promise<unknown>;
    },
    appendIfCredentialMatches(record: SessionIssueRecord, expectedPasswordHash: string): Promise<boolean> {
      return Reflect.apply(append, repository, [record, expectedPasswordHash]) as Promise<boolean>;
    }
  });
}

/** One shared gate per issuer; construction performs no authentication work. */
export function createAuthSessionIssuer(
  repository: SessionIssuanceRepository,
  configuration: unknown,
  clock: () => number = Date.now
): AuthSessionIssuer {
  // Only construction is normalized. Deferred query, crypto and clock failures keep identity.
  try {
    if (!plainObject(configuration) || typeof clock !== 'function') return invalidConfiguration();
    const keys = Reflect.ownKeys(configuration);
    if (keys.length !== 2 || keys.some(key => key !== 'lifetimeMs' && key !== 'admission')) {
      return invalidConfiguration();
    }
    const lifetimeMs = ownData(configuration, 'lifetimeMs');
    const admission = ownData(configuration, 'admission');
    if (typeof lifetimeMs !== 'number' || !Number.isSafeInteger(lifetimeMs) || lifetimeMs <= 0) {
      return invalidConfiguration();
    }
    const capturedRepository = captureRepository(repository);
    const gate = createAuthAdmissionGate(admission);
    return Object.freeze({
      issue(userId: unknown, password: unknown) {
        return gate.run(() => issueAuthSession(userId, password, capturedRepository, {lifetimeMs, clock}));
      }
    });
  } catch {
    return invalidConfiguration();
  }
}
