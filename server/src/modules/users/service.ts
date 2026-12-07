import {DomainError, identifier, requirePrincipal} from '../../core/errors.ts';
import type {RevalidateUserPrincipal, SelfUserView, UserReader} from './types.ts';
const fail: () => never = () => {throw new DomainError('INTERNAL_ERROR');};
const time = (x: unknown): x is number => typeof x==='number' && Number.isSafeInteger(x) && Math.abs(x)<=8640000000000000;
function own(value: object,key: string): unknown {const d=Object.getOwnPropertyDescriptor(value,key);return d && Object.hasOwn(d,'value') ? d.value : fail();}
/** Account metadata only: this projection grants no permission to persist user content. */
export function projectSelfUser(principal: unknown, stored: unknown, now: number): SelfUserView {
  const actor=requirePrincipal(principal);
  if(stored===null)throw new DomainError('AUTH_REQUIRED');
  let userId: string,createdAt: number,disabledAt: number|null;
  try {
    if(!time(now) || !stored || typeof stored!=='object' || Array.isArray(stored) || ![null,Object.prototype].includes(Object.getPrototypeOf(stored)))fail();
    if(Reflect.ownKeys(stored).length!==3)fail();
    const id=own(stored,'userId'),created=own(stored,'createdAt'),disabled=own(stored,'disabledAt');
    if(!identifier(id) || id!==actor.userId || !time(created) || created>now || (disabled!==null && (!time(disabled) || disabled<created)))fail();
    userId=id;createdAt=created;disabledAt=disabled;
  } catch {return fail();}
  if(disabledAt!==null)throw new DomainError('AUTH_REQUIRED');
  return Object.freeze({userId,createdAt:new Date(createdAt).toISOString()});
}
/** Revalidation after the read closes the observed I/O window; it is not SQL atomicity. */
export async function readSelfUser(principal: unknown,reader: UserReader,clock: ()=>number,revalidate: RevalidateUserPrincipal): Promise<SelfUserView> {
  const actor=requirePrincipal(principal);
  let find: (userId: string)=>Promise<unknown>;
  try {
    if(!reader || typeof reader!=='object' || typeof clock!=='function' || typeof revalidate!=='function')fail();
    const fn=own(reader,'findByUserId');if(typeof fn!=='function')fail();find=fn as typeof find;
  } catch {return fail();}
  const stored=await Reflect.apply(find,reader,[actor.userId]);
  const current=requirePrincipal(await revalidate());
  if(current.userId!==actor.userId || current.sessionId!==actor.sessionId)throw new DomainError('AUTH_REQUIRED');
  return projectSelfUser(current,stored,clock());
}
