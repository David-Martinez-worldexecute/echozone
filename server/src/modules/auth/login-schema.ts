import {errorResponse} from './session-schema.ts';

const requestId={type:'string',pattern:'^[A-Za-z0-9._:-]{1,64}$'} as const;
export const sessionLoginSchema={
  querystring:{type:'object',properties:{},additionalProperties:false},
  body:{type:'object',additionalProperties:false,required:['userId','password'],properties:{
    userId:{type:'string',minLength:1,maxLength:100,not:{pattern:'[^A-Za-z0-9_-]'}},
    // Password limits are UTF-16 code units in the existing core, not JSON Schema code points.
    password:{type:'string'},
  }},
  response:{
    201:{type:'object',additionalProperties:false,required:['success','data','error','requestId'],properties:{
      success:{type:'boolean',const:true},error:{type:'null'},requestId,
      data:{type:'object',additionalProperties:false,required:['userId','sessionId','token','expiresAt'],properties:{
        userId:{type:'string'},sessionId:{type:'string'},token:{type:'string'},expiresAt:{type:'string'},
      }},
    }},
    '4xx':errorResponse,'5xx':errorResponse,
  },
} as const;
