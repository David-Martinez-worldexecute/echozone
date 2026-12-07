import {errorResponse} from '../auth/session-schema.ts';
export const selfUserSchema = {
  querystring:{type:'object',properties:{},additionalProperties:false},
  response:{
    200:{type:'object',additionalProperties:false,required:['success','data','error','requestId'],properties:{
      success:{type:'boolean',const:true},error:{type:'null'},requestId:{type:'string',pattern:'^[A-Za-z0-9._:-]{1,64}$'},
      data:{type:'object',additionalProperties:false,required:['userId','createdAt'],properties:{userId:{type:'string'},createdAt:{type:'string',format:'date-time'}}},
    }},'4xx':errorResponse,'5xx':errorResponse,
  },
} as const;
