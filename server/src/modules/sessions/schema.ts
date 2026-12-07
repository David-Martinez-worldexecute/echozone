import {errorResponse} from '../auth/session-schema.ts';

export const expressionSessionSchema = {
  params: {
    type: 'object', additionalProperties: false, required: ['sessionId'],
    properties: {sessionId: {type: 'string', minLength: 1, maxLength: 100, pattern: '^[A-Za-z0-9_-]+$', not: {pattern: '[^A-Za-z0-9_-]'}}},
  },
  querystring: {type: 'object', properties: {}, additionalProperties: false},
  response: {
    200: {
      type: 'object', additionalProperties: false, required: ['success', 'data', 'error', 'requestId'],
      properties: {
        success: {type: 'boolean', const: true}, error: {type: 'null'}, requestId: {type: 'string', pattern: '^[A-Za-z0-9._:-]{1,64}$'},
        data: {
          type: 'object', additionalProperties: false, required: ['sessionId', 'createdAt'],
          properties: {sessionId: {type: 'string'}, createdAt: {type: 'string', format: 'date-time'}},
        },
      },
    },
    '4xx': errorResponse, '5xx': errorResponse,
  },
} as const;
