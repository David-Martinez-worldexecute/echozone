import {errorResponse} from '../auth/session-schema.ts';

export const expressionSchema = {
  params: {
    type: 'object', additionalProperties: false, required: ['expressionId'],
    properties: {expressionId: {type: 'string', minLength: 1, maxLength: 100, pattern: '^[A-Za-z0-9_-]+$', not: {pattern: '[^A-Za-z0-9_-]'}}},
  },
  querystring: {type: 'object', properties: {}, additionalProperties: false},
  response: {
    200: {
      type: 'object', additionalProperties: false, required: ['success', 'data', 'error', 'requestId'],
      properties: {
        success: {type: 'boolean', const: true}, error: {type: 'null'}, requestId: {type: 'string', pattern: '^[A-Za-z0-9._:-]{1,64}$'},
        data: {
          type: 'object', additionalProperties: false, required: ['expressionId', 'sessionId', 'content', 'createdAt'],
          properties: {expressionId: {type: 'string'}, sessionId: {type: 'string'}, content: {type: 'string', minLength: 1, maxLength: 20000}, createdAt: {type: 'string', format: 'date-time'}},
        },
      },
    },
    '4xx': errorResponse, '5xx': errorResponse,
  },
} as const;
