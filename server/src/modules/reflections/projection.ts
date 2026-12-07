import type {Evidence, MirrorProjection, ReflectionNode} from '../../core/contracts.ts';
import {demand, identifier, record, requirePrincipal} from '../../core/errors.ts';
import {requireCloudConsent} from '../consent/policy.ts';
import {evidenceValid} from '../safety/evidence.ts';
function text(value: unknown): value is string {return typeof value==='string' && value.trim().length>0 && value.length<=20000;}
/** Pure preparation only: this function performs no write and is not an authentication endpoint. */
export function projectMirrorCard(principal: unknown, reflection: unknown, confirmations: unknown, consentHistory: unknown, nowMs: number = Date.now()): MirrorProjection {
  const actor=requirePrincipal(principal);
  demand(record(reflection) && reflection.ownerId===actor.userId,'RESOURCE_NOT_FOUND');
  requireCloudConsent(actor,consentHistory,nowMs);
  demand(identifier(reflection.id) && Number.isSafeInteger(reflection.version) && Number(reflection.version)>=0);
  demand(record(reflection.source) && reflection.source.ownerId===actor.userId && identifier(reflection.source.id) && text(reflection.source.text));
  const source={id:reflection.source.id,ownerId:actor.userId,text:reflection.source.text};
  demand(Array.isArray(reflection.nodes) && reflection.nodes.length<=64);
  const nodes=new Map<string,ReflectionNode>(),allIds=new Set<string>(),superseded=new Set<string>();
  for(const node of reflection.nodes){
    demand(record(node) && identifier(node.id) && !allIds.has(node.id) && (node.type==='fact'||node.type==='feeling'||node.type==='hypothesis') && text(node.text));
    allIds.add(node.id);
    demand(node.superseded===undefined || typeof node.superseded==='boolean');
    if(node.superseded===true){superseded.add(node.id);continue;}
    demand(evidenceValid(source,node.evidence),'EVIDENCE_INVALID');
    const e=node.evidence as Evidence;nodes.set(node.id,{id:node.id,type:node.type,text:node.text,evidence:{sourceId:e.sourceId,start:e.start,end:e.end,quote:e.quote}});
  }
  demand(Array.isArray(confirmations) && confirmations.length<=64);
  const seen=new Set<string>();const confirmed: MirrorProjection['confirmed'][number][]=[];
  for(const decision of confirmations){
    demand(record(decision) && identifier(decision.nodeId) && !seen.has(decision.nodeId) && (decision.decision==='accept'||decision.decision==='partially_accept'||decision.decision==='reject'));
    demand(decision.reflectionVersion===reflection.version,'REVISION_CONFLICT');
    demand(decision.revision===null || text(decision.revision));
    demand(!superseded.has(decision.nodeId),'REVISION_CONFLICT');
    const node=nodes.get(decision.nodeId);demand(node);seen.add(decision.nodeId);
    if(decision.decision==='reject')continue;
    if(decision.decision==='partially_accept')demand(text(decision.revision));
    const revision=decision.revision as string | null;
    confirmed.push({nodeId:node.id,originalType:node.type,proposedText:node.text,userRevision:revision,acceptedText:revision===null?node.text:revision,evidence:{...node.evidence}});
  }
  demand(confirmed.length>0,'CONFIRMATION_REQUIRED');
  return structuredClone({reflectionId:reflection.id,reflectionVersion:Number(reflection.version),ownerId:actor.userId,source,confirmed});
}
