import {randomUUID} from 'node:crypto';
import {DomainError, demand, identifier, requirePrincipal} from '../../core/errors.ts';
import {digestSessionToken} from '../auth/session-token.ts';
import {resolveSessionPrincipal} from '../auth/session-principal.ts';
import {projectConsentStatus} from './service.ts';
import type {ConsentView} from './types.ts';
import type {ConsentAppend, ConsentChange, ConsentTransactions} from './write-types.ts';

/** An explicit single-purpose decision; no defaults, owner input or Boolean coercion. */
export function parseConsentChange(input: unknown): ConsentChange {
  try {
    demand(input!==null && typeof input==='object' && !Array.isArray(input));
    demand([Object.prototype,null].includes(Object.getPrototypeOf(input)));
    const keys=Reflect.ownKeys(input);demand(keys.length===3 && ['scope','granted','expectedSequence'].every(k=>keys.includes(k)));
    const get=(key: string): unknown=>{const d=Object.getOwnPropertyDescriptor(input,key);demand(d && 'value' in d);return d.value;};
    const scope=get('scope'),granted=get('granted'),expectedSequence=get('expectedSequence');
    demand(scope==='cloud-save' || scope==='ai-analysis');demand(typeof granted==='boolean');
    demand(typeof expectedSequence==='number' && Number.isSafeInteger(expectedSequence) && expectedSequence>=0);
    return Object.freeze({scope,granted,expectedSequence});
  } catch {throw new DomainError('INPUT_INVALID');}
}

/** Transaction core for explicit server composition; not a cloud-save permission. */
export async function changeConsent(
  principal: unknown, token: unknown, input: unknown, transactions: ConsentTransactions,
  clock: () => number=Date.now, makeId: () => string=()=> 'cns_'+randomUUID(),
): Promise<ConsentView> {
  const actor=Object.freeze(requirePrincipal(principal));
  const change=parseConsentChange(input),digest=digestSessionToken(token);
  demand(transactions && typeof transactions.withTransaction==='function' && typeof clock==='function' && typeof makeId==='function','INTERNAL_ERROR');
  return transactions.withTransaction(async tx=>{
    await tx.lockIdentity(actor,digest);
    const authenticate=async (): Promise<number>=>{
      let sampled=NaN;
      const current=await resolveSessionPrincipal(token,tx.sessionReader,()=>{
        sampled=clock();demand(Number.isSafeInteger(sampled) && Math.abs(sampled)<=8640000000000000,'INTERNAL_ERROR');return sampled;
      });
      demand(current.userId===actor.userId && current.sessionId===actor.sessionId,'AUTH_REQUIRED');
      return sampled;
    };
    await authenticate();
    const latest=await tx.consentReader.findLatestForOwner(actor.userId);
    const now=await authenticate();
    const current=projectConsentStatus(actor,latest,now).consents.find(row=>row.scope===change.scope);
    demand(current!==undefined,'INTERNAL_ERROR');
    demand((current.sequence ?? 0)===change.expectedSequence && change.expectedSequence<Number.MAX_SAFE_INTEGER,'REVISION_CONFLICT');
    const id=makeId();demand(identifier(id),'INTERNAL_ERROR');
    const record: ConsentAppend=Object.freeze({id,ownerId:actor.userId,scope:change.scope,sequence:change.expectedSequence+1,granted:change.granted,createdAt:now,revokedAt:change.granted?null:now,expiresAt:null});
    await tx.append(record);
    // A session that expires while INSERT is pending must fail before COMMIT.
    const completed=await authenticate();demand(completed>=now,'INTERNAL_ERROR');
    const view=projectConsentStatus(actor,[record],completed).consents.find(row=>row.scope===change.scope);
    demand(view!==undefined,'INTERNAL_ERROR');return view;
  });
}
