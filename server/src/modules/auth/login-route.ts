import type {FastifyInstance} from 'fastify';
import {DomainError,demand,identifier,successEnvelope} from '../../core/errors.ts';
import {digestSessionToken} from './session-token.ts';
import {sessionLoginSchema} from './login-schema.ts';
import type {AuthSessionIssuer} from './login-types.ts';
import type {IssuedAuthSession} from './issuance-types.ts';

const internal:()=>never=()=>{throw new DomainError('INTERNAL_ERROR');};
function response(input:unknown,userId:string):IssuedAuthSession {
  try {
    if(input===null||typeof input!=='object'||Array.isArray(input))return internal();
    const prototype=Object.getPrototypeOf(input);
    if(prototype!==Object.prototype&&prototype!==null)return internal();
    const names=['userId','sessionId','token','expiresAt'];
    const keys=Reflect.ownKeys(input);
    if(keys.length!==names.length||keys.some(key=>typeof key!=='string'||!names.includes(key)))return internal();
    const values:Record<string,unknown>=Object.create(null);
    for(const key of names){const d=Object.getOwnPropertyDescriptor(input,key);if(!d||!Object.hasOwn(d,'value'))return internal();values[key]=d.value;}
    if(values.userId!==userId||!identifier(values.sessionId)||typeof values.token!=='string'||typeof values.expiresAt!=='string')return internal();
    digestSessionToken(values.token);
    const at=new Date(values.expiresAt).getTime();
    if(!Number.isSafeInteger(at)||new Date(at).toISOString()!==values.expiresAt)return internal();
    return Object.freeze({userId,sessionId:values.sessionId,token:values.token,expiresAt:values.expiresAt});
  } catch {return internal();}
}

/** Explicit account-ID/password transport; no cookies, browser persistence or listener. */
export function registerSessionLoginRoute(app:FastifyInstance,issuer:AuthSessionIssuer):void {
  let issue:AuthSessionIssuer['issue'];
  try {
    const d=Object.getOwnPropertyDescriptor(issuer,'issue');
    if(!d||!Object.hasOwn(d,'value')||typeof d.value!=='function')throw new Error();
    issue=d.value;
  } catch {throw new TypeError('Explicit server session issuer required.');}
  app.post('/api/v1/auth/session',{schema:sessionLoginSchema},async(request,reply)=>{
    demand(request.headers.authorization===undefined);
    const body=request.body as {userId:unknown;password:unknown};
    demand(identifier(body.userId)&&typeof body.password==='string'&&body.password.length>=8&&body.password.length<=1024);
    const result=response(await Reflect.apply(issue,issuer,[body.userId,body.password]),body.userId);
    return reply.code(201).send(successEnvelope(result,request.id));
  });
}
