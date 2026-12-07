import {randomUUID} from 'node:crypto';
import {DomainError, demand, identifier} from '../../core/errors.ts';
import {verifyPassword} from './password.ts';
import {createSessionToken, digestSessionToken} from './session-token.ts';
import type {AuthCredential, IssuedAuthSession, SessionIssuanceRepository, SessionIssueOptions} from './issuance-types.ts';

// A public synthetic hash with the exact existing whitelist cost. No account owns it.
const DUMMY_HASH = '$scrypt$v1-utf16le$N=32768,r=8,p=3,maxmem=67108864$' + 'A'.repeat(22) + '$' + 'A'.repeat(43);
const MAX_DATE = 8640000000000000;
const fail: () => never = () => {throw new DomainError('INTERNAL_ERROR');};
function data(input: unknown, names: readonly string[], exact = true): Record<string, unknown> {
  try {
    if (input === null || typeof input !== 'object' || Array.isArray(input)) return fail();
    const prototype=Object.getPrototypeOf(input);if(prototype!==Object.prototype&&prototype!==null)return fail();
    if(exact){const keys=Reflect.ownKeys(input);if(keys.length!==names.length||keys.some(k=>typeof k!=='string'||!names.includes(k)))return fail();}
    const result:Record<string,unknown>=Object.create(null);
    for(const name of names){const p=Object.getOwnPropertyDescriptor(input,name);if(!p||!Object.prototype.hasOwnProperty.call(p,'value'))return fail();result[name]=p.value;}
    return result;
  } catch {return fail();}
}
function time(value: unknown): value is number {return typeof value==='number'&&Number.isSafeInteger(value)&&Math.abs(value)<=MAX_DATE;}
function credential(input: unknown, userId: string): AuthCredential | null {
  if(input===null)return null;
  const row=data(input,['id','passwordHash','disabledAt']);
  if(row.id!==userId||!identifier(row.id)||typeof row.passwordHash!=='string'||row.passwordHash.length===0||row.passwordHash.length>512||!(row.disabledAt===null||time(row.disabledAt)))return fail();
  const result={id:row.id,disabledAt:row.disabledAt} as {id:string;disabledAt:number|null;passwordHash:string};
  Object.defineProperty(result,'passwordHash',{value:row.passwordHash,enumerable:false});return Object.freeze(result);
}
function settings(input: unknown): Required<SessionIssueOptions> {
  try {
    if(input===null||typeof input!=='object'||Array.isArray(input))return fail();
    const prototype=Object.getPrototypeOf(input);if(prototype!==Object.prototype&&prototype!==null)return fail();
    const allowed=['lifetimeMs','clock','makeId','makeToken','verify'];
    const keys=Reflect.ownKeys(input);if(keys.some(k=>typeof k!=='string'||!allowed.includes(k)))return fail();
    const values=data(input,keys as string[]);
    const lifetimeMs=values.lifetimeMs;if(typeof lifetimeMs!=='number'||!Number.isSafeInteger(lifetimeMs)||lifetimeMs<=0)return fail();
    for(const key of ['clock','makeId','makeToken','verify'])if(Object.hasOwn(values,key)&&typeof values[key]!=='function')return fail();
    return {lifetimeMs,clock:(values.clock??Date.now) as ()=>number,makeId:(values.makeId??(()=> 'asn_'+randomUUID())) as ()=>string,makeToken:(values.makeToken??createSessionToken) as Required<SessionIssueOptions>['makeToken'],verify:(values.verify??verifyPassword) as Required<SessionIssueOptions>['verify']};
  } catch {return fail();}
}
/** Internal password-to-session core. No username policy, HTTP route or implicit persistence. */
export async function issueAuthSession(userId: unknown, password: unknown, repository: SessionIssuanceRepository, options: SessionIssueOptions): Promise<IssuedAuthSession> {
  demand(identifier(userId)&&typeof password==='string'&&password.length>=8&&password.length<=1024);
  const config=settings(options),methods=data(repository,['findCredentialByUserId','appendIfCredentialMatches']);
  const find=methods.findCredentialByUserId,append=methods.appendIfCredentialMatches;
  if(typeof find!=='function'||typeof append!=='function')return fail();
  const row=credential(await find.call(repository,userId),userId);
  const eligible=row!==null&&row.disabledAt===null;
  const verified:unknown=await config.verify(password,eligible?row.passwordHash:DUMMY_HASH);
  if(typeof verified!=='boolean')return fail();
  demand(eligible&&verified,'AUTH_REQUIRED');
  const at=config.clock();if(!time(at))return fail();
  const expires=at+config.lifetimeMs;if(!time(expires)||expires<=at)return fail();
  const id=config.makeId();if(!identifier(id))return fail();
  const pair=data(config.makeToken(),['token','tokenDigest']);
  let tokenDigest:string;try{tokenDigest=digestSessionToken(pair.token);}catch{return fail();}
  if(pair.tokenDigest!==tokenDigest||typeof pair.token!=='string')return fail();
  const record=Object.freeze({id,ownerId:userId,tokenDigest,createdAt:at,expiresAt:expires});
  const saved:unknown=await append.call(repository,record,row.passwordHash);
  if(typeof saved!=='boolean')return fail();
  demand(saved,'AUTH_REQUIRED');
  const completed=config.clock();if(!time(completed)||completed<at)return fail();
  demand(completed<expires,'AUTH_REQUIRED');
  return Object.freeze({userId,sessionId:id,token:pair.token,expiresAt:new Date(expires).toISOString()});
}
