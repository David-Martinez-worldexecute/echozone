import type {FastifyInstance} from 'fastify';
import {DomainError, errorEnvelope} from './errors.ts';

const httpErrors: Readonly<Record<string, readonly [number, string, string]>> = {
  FST_ERR_VALIDATION: [422, 'INPUT_INVALID', '请求数据不完整。'],
  FST_ERR_CTP_INVALID_JSON_BODY: [400, 'BAD_REQUEST', '请求格式有误。'],
  FST_ERR_CTP_EMPTY_JSON_BODY: [400, 'BAD_REQUEST', '请求格式有误。'],
  FST_ERR_CTP_BODY_TOO_LARGE: [413, 'PAYLOAD_TOO_LARGE', '请求内容过长。'],
  FST_ERR_CTP_INVALID_MEDIA_TYPE: [415, 'UNSUPPORTED_MEDIA_TYPE', '请求格式暂不支持。'],
  FST_ERR_BAD_URL: [400, 'BAD_REQUEST', '请求地址有误。'],
};

/** Never serialize framework validation details, SQL errors, headers or input. */
export function installHttpErrors(app: FastifyInstance): void {
  app.setErrorHandler((error: unknown, request, reply) => {
    if (error instanceof DomainError) {
      const response = errorEnvelope(error, request.id);
      return reply.code(response.status).send(response.body);
    }
    const code = error instanceof Error && 'code' in error && typeof error.code === 'string' ? error.code : '';
    const known = Object.hasOwn(httpErrors, code) ? httpErrors[code] : undefined;
    if (known) return reply.code(known[0]).send({success:false, data:null, error:{code:known[1], message:known[2]}, requestId:request.id});
    const response = errorEnvelope(error, request.id);
    return reply.code(response.status).send(response.body);
  });
  app.setNotFoundHandler((request, reply) => reply.code(404).send({
    success:false, data:null, error:{code:'RESOURCE_NOT_FOUND', message:'记录不存在。'}, requestId:request.id,
  }));
}
