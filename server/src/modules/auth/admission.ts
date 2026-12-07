import {performance} from 'node:perf_hooks';
import {DomainError} from '../../core/errors.ts';
import type {AuthAdmissionGate, AuthAdmissionPolicy} from './admission-types.ts';

const monotonicNow = performance.now.bind(performance);
const invalidPolicy = (): never => {throw new TypeError('Explicit bounded authentication admission policy required.');};
type CapturedPolicy = Required<AuthAdmissionPolicy>;
function capture(input: unknown): CapturedPolicy {
  try {
    if(input===null||typeof input!=='object'||Array.isArray(input))return invalidPolicy();
    const prototype=Object.getPrototypeOf(input);if(prototype!==Object.prototype&&prototype!==null)return invalidPolicy();
    const allowed=['maxConcurrent','maxAttempts','windowMs','clock'];
    const keys=Reflect.ownKeys(input);if(keys.some(k=>typeof k!=='string'||!allowed.includes(k)))return invalidPolicy();
    const values:Record<string,unknown>=Object.create(null);
    for(const key of keys){const d=Object.getOwnPropertyDescriptor(input,key);if(!d||!Object.hasOwn(d,'value'))return invalidPolicy();values[key as string]=d.value;}
    const {maxConcurrent,maxAttempts,windowMs}=values;
    if(typeof maxConcurrent!=='number'||!Number.isSafeInteger(maxConcurrent)||maxConcurrent<=0)return invalidPolicy();
    if(typeof maxAttempts!=='number'||!Number.isSafeInteger(maxAttempts)||maxAttempts<=0)return invalidPolicy();
    if(typeof windowMs!=='number'||!Number.isSafeInteger(windowMs)||windowMs<=0)return invalidPolicy();
    if(Object.hasOwn(values,'clock')&&typeof values.clock!=='function')return invalidPolicy();
    const clock=(Object.hasOwn(values,'clock')?values.clock:()=>Math.floor(monotonicNow())) as ()=>number;
    return Object.freeze({maxConcurrent,maxAttempts,windowMs,clock});
  } catch {return invalidPolicy();}
}

/** No queue, timers, keys, secrets, ambient configuration or automatic retries. */
export function createAuthAdmissionGate(policy: unknown): AuthAdmissionGate {
  const {maxConcurrent,maxAttempts,windowMs,clock}=capture(policy);
  let active=0,attempts=0;
  let startedAt:number|undefined,lastAt:number|undefined;
  let readingClock=false;
  async function run<T>(work:()=>T|PromiseLike<T>):Promise<T> {
    if(typeof work!=='function'||readingClock)throw new DomainError('INTERNAL_ERROR');
    let at:unknown;
    readingClock=true;
    try {at=clock();} finally {readingClock=false;}
    if(typeof at!=='number'||!Number.isSafeInteger(at)||at<0||(lastAt!==undefined&&at<lastAt))throw new DomainError('INTERNAL_ERROR');
    lastAt=at;
    if(startedAt===undefined||at-startedAt>=windowMs){startedAt=at;attempts=0;}
    if(active>=maxConcurrent||attempts>=maxAttempts)throw new DomainError('AUTH_RATE_LIMITED');
    active+=1;attempts+=1;
    try {return await work();} finally {active-=1;}
  }
  return Object.freeze({run});
}
