import {DomainError, identifier, requirePrincipal} from '../../core/errors.ts';
import type {ConsentReader, ConsentScope, ConsentStatus, ConsentView, RevalidatePrincipal, StoredConsent} from './types.ts';
const scopes: readonly ConsentScope[] = ['cloud-save','ai-analysis'];
const fail: () => never = () => { throw new DomainError('INTERNAL_ERROR'); };
function own(value: object, key: string): unknown {const d=Object.getOwnPropertyDescriptor(value,key);return d && 'value' in d ? d.value : fail();}
function timestamp(value: unknown): value is number {return typeof value==='number' && Number.isSafeInteger(value) && Math.abs(value)<=8640000000000000;}
/** A read projection, not permission to save. The write path must recheck in its own transaction. */
export function projectConsentStatus(principal: unknown, rows: unknown, now: number): ConsentStatus {
  const actor=requirePrincipal(principal);
  try {
    if(!timestamp(now) || !Array.isArray(rows) || rows.length>2) fail();
    const latest=new Map<ConsentScope,StoredConsent>();
    for(const item of rows){
      if(item===null || typeof item!=='object' || Array.isArray(item) || ![null,Object.prototype].includes(Object.getPrototypeOf(item))) fail();
      const ownerId=own(item,'ownerId'),scope=own(item,'scope'),sequence=own(item,'sequence'),granted=own(item,'granted'),createdAt=own(item,'createdAt'),revokedAt=own(item,'revokedAt'),expiresAt=own(item,'expiresAt');
      if(!identifier(ownerId) || ownerId!==actor.userId || (scope!=='cloud-save' && scope!=='ai-analysis') || typeof sequence!=='number' || !Number.isSafeInteger(sequence) || sequence<1 || typeof granted!=='boolean' || !timestamp(createdAt) || createdAt>now || (revokedAt!==null && (!timestamp(revokedAt) || revokedAt<createdAt || revokedAt>now)) || (expiresAt!==null && (!timestamp(expiresAt) || expiresAt<=createdAt)) || (granted && revokedAt!==null) || latest.has(scope)) fail();
      latest.set(scope,{ownerId,scope,sequence,granted,createdAt,revokedAt,expiresAt});
    }
    const consents: ConsentView[]=scopes.map(scope=>{
      const row=latest.get(scope);
      if(!row) return Object.freeze({scope,granted:false,status:'not-granted',sequence:null,expiresAt:null});
      const expired=row.expiresAt!==null && row.expiresAt<=now;
      return Object.freeze({scope,granted:row.granted && !expired,status:!row.granted?'revoked':expired?'expired':'granted',sequence:row.sequence,expiresAt:row.expiresAt===null?null:new Date(row.expiresAt).toISOString()});
    });
    return Object.freeze({consents:Object.freeze(consents)});
  } catch { return fail(); }
}
/** Revalidate the session after I/O, then sample time; no database atomicity is implied. */
export async function readConsentStatus(principal: unknown, reader: ConsentReader, clock: () => number, revalidate: RevalidatePrincipal): Promise<ConsentStatus> {
  const actor=requirePrincipal(principal);
  const rows=await reader.findLatestForOwner(actor.userId);
  const current=requirePrincipal(await revalidate());
  if(current.userId!==actor.userId || current.sessionId!==actor.sessionId) throw new DomainError('AUTH_REQUIRED');
  return projectConsentStatus(current,rows,clock());
}
