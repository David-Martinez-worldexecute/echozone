const emptyQuery = {type:'object', properties:{}, additionalProperties:false} as const;
const requestId = {type:'string', pattern:'^[A-Za-z0-9._:-]{1,64}$'} as const;
const error = {type:'object', additionalProperties:false, required:['code','message'], properties:{code:{type:'string'},message:{type:'string'}}} as const;
export const errorResponse = {
  type:'object', additionalProperties:false, required:['success','data','error','requestId'],
  properties:{success:{type:'boolean',const:false},data:{type:'null'},error,requestId},
} as const;
export const sessionSchema = {
  querystring:emptyQuery,
  response:{
    200:{type:'object',additionalProperties:false,required:['success','data','error','requestId'],properties:{
      success:{type:'boolean',const:true},error:{type:'null'},requestId,
      data:{type:'object',additionalProperties:false,required:['userId','sessionId'],properties:{userId:{type:'string'},sessionId:{type:'string'}}},
    }},
    '4xx':errorResponse, '5xx':errorResponse,
  },
} as const;
export const healthSchema = {querystring:emptyQuery} as const;
