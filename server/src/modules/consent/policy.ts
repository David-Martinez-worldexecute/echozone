import type {CloudConsent} from '../../core/contracts.ts';
import {demand, identifier, record, requirePrincipal} from '../../core/errors.ts';
/** Database adapters must read this append-only history inside the eventual write transaction. */
export function requireCloudConsent(principal: unknown, history: unknown, nowMs: number = Date.now()): Readonly<{sequence: number}> {
  const actor=requirePrincipal(principal);
  demand(Number.isFinite(nowMs));
  demand(Array.isArray(history) && history.length<=1000,'CONSENT_REQUIRED');
  const sequences=new Set<string>();let current: CloudConsent | null=null;
  for(const item of history){
    demand(record(item) && identifier(item.ownerId) && Number.isSafeInteger(item.sequence) && Number(item.sequence)>0 && (item.scope==='cloud-save'||item.scope==='ai-analysis') && (item.decision==='granted'||item.decision==='revoked') && (item.expiresAt===null || (typeof item.expiresAt==='string' && Number.isFinite(Date.parse(item.expiresAt)))),'CONSENT_REQUIRED');
    const key=item.ownerId+':'+item.scope+':'+String(item.sequence);demand(!sequences.has(key),'CONSENT_REQUIRED');sequences.add(key);
    if(item.ownerId===actor.userId && item.scope==='cloud-save' && (!current || Number(item.sequence)>current.sequence))current={ownerId:item.ownerId,sequence:Number(item.sequence),scope:item.scope,decision:item.decision,expiresAt:item.expiresAt};
  }
  demand(current && current.decision==='granted' && (current.expiresAt===null || Date.parse(current.expiresAt)>nowMs),'CONSENT_REQUIRED');
  return Object.freeze({sequence:current.sequence});
}
