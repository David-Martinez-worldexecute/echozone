import {consentSchema} from './schema.ts';

/** Reuse the established closed consent view and error envelopes. */
const view=consentSchema.response[200].properties.data.properties.consents.items;
export const consentWriteSchema={
  querystring:consentSchema.querystring,
  body:{
    type:'object',additionalProperties:false,
    required:['scope','granted','expectedSequence'],
    properties:{
      scope:{enum:['cloud-save','ai-analysis']},
      granted:{type:'boolean'},
      expectedSequence:{type:'integer',minimum:0,maximum:9007199254740991},
    },
  },
  response:{
    200:{
      type:'object',additionalProperties:false,required:['success','data','error','requestId'],
      properties:{success:{const:true},data:view,error:{type:'null'},requestId:{type:'string'}},
    },
    '4xx':consentSchema.response['4xx'],
    '5xx':consentSchema.response['5xx'],
  },
} as const;
