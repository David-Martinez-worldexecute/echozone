import type {ApiEnvelope, Principal} from './contracts.ts';
const definitions = {
  AUTH_REQUIRED: [401, '请先登录。'],
  RESOURCE_NOT_FOUND: [404, '记录不存在。'],
  CONSENT_REQUIRED: [403, '尚未取得有效云保存授权。'],
  INPUT_INVALID: [422, '请求数据不完整。'],
  EVIDENCE_INVALID: [422, '原话依据与来源不一致。'],
  CONFIRMATION_REQUIRED: [422, '请先确认要保存的理解。'],
  REVISION_CONFLICT: [409, '记录已更新，请重新核对。'],
  AUTH_RATE_LIMITED: [429, '认证请求暂时繁忙，请稍后再试。'],
  INTERNAL_ERROR: [500, '服务暂时未完成请求。']
} as const;
export type ErrorCode = keyof typeof definitions;
export class DomainError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  constructor(code: ErrorCode) {super(definitions[code][1]);this.name='DomainError';this.code=code;this.status=definitions[code][0];}
}
export function demand(value: unknown, code: ErrorCode = 'INPUT_INVALID'): asserts value {if(!value) throw new DomainError(code);}
export function record(value: unknown): value is Record<string, unknown> {return value!==null && typeof value==='object' && !Array.isArray(value);}
export function identifier(value: unknown): value is string {return typeof value==='string' && /^[A-Za-z0-9_-]{1,100}$/.test(value);}
/** Only the future authentication adapter supplies this value; never use request.body as Principal. */
export function requirePrincipal(value: unknown): Principal {
  demand(record(value) && value.kind==='authenticated' && identifier(value.userId) && identifier(value.sessionId),'AUTH_REQUIRED');
  return {kind:'authenticated',userId:value.userId,sessionId:value.sessionId};
}
function correlation(value: string): string {if(!/^[A-Za-z0-9._:-]{1,64}$/.test(value)) throw new TypeError('Invalid server requestId.');return value;}
export function successEnvelope<T>(data: T, requestId: string): ApiEnvelope<T> {return {success:true,data,error:null,requestId:correlation(requestId)};}
export function errorEnvelope(error: unknown, requestId: string): {status: number; body: ApiEnvelope<never>} {
  const code = error instanceof DomainError && Object.prototype.hasOwnProperty.call(definitions,error.code) ? error.code : 'INTERNAL_ERROR';
  return {status:definitions[code][0],body:{success:false,data:null,error:{code,message:definitions[code][1]},requestId:correlation(requestId)}};
}
