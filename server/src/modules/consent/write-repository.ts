import {DomainError, demand, identifier} from '../../core/errors.ts';
import {createPgSessionReader} from '../auth/session-repository.ts';
import type {QueryPort} from '../auth/session-repository.ts';
import {createPgConsentReader} from './repository.ts';
import type {ConsentAppend, ConsentClient, ConsentPool, ConsentTransactions, ConsentWriteTransaction} from './write-types.ts';
import type {Principal} from '../../core/contracts.ts';

const BEGIN = 'BEGIN ISOLATION LEVEL READ COMMITTED';
const LOCK_OWNER = 'SELECT id FROM users WHERE id=$1 FOR UPDATE';
const LOCK_SESSION = 'SELECT id FROM auth_sessions WHERE id=$1 AND owner_id=$2 AND token_digest=$3 FOR UPDATE';
const INSERT = `INSERT INTO consent_records (id,owner_id,sequence,scope,granted,created_at,revoked_at,expires_at)
VALUES ($1,$2,$3,$4,$5::boolean,$6::timestamptz,NULLIF($7,'')::timestamptz,NULL)
RETURNING id`;
const APPEND_FIELDS = ['id','ownerId','sequence','scope','granted','createdAt','revokedAt','expiresAt'];
type Identity = Readonly<{userId: string; sessionId: string; digest: string}>;

function own(value: object, key: string): unknown {
  const property = Object.getOwnPropertyDescriptor(value,key);
  demand(property && Object.prototype.hasOwnProperty.call(property,'value'),'INTERNAL_ERROR');
  return property.value;
}

function fields(value: unknown, names: readonly string[], exact = false): Record<string,unknown> {
  demand(value!==null && typeof value==='object' && !Array.isArray(value),'INTERNAL_ERROR');
  const prototype = Object.getPrototypeOf(value);
  demand(prototype===Object.prototype || prototype===null,'INTERNAL_ERROR');
  if (exact) {
    const keys = Reflect.ownKeys(value);
    demand(keys.length===names.length && keys.every(key=>typeof key==='string' && names.includes(key)),'INTERNAL_ERROR');
  }
  const result: Record<string,unknown> = Object.create(null);
  for (const key of names) result[key]=own(value,key);
  return result;
}

function identity(actor: unknown, digest: unknown): Identity {
  let values: Record<string,unknown>;
  try {values=fields(actor,['kind','userId','sessionId'],true);} catch {throw new DomainError('AUTH_REQUIRED');}
  const kind=values.kind,userId=values.userId,sessionId=values.sessionId;
  demand(kind==='authenticated' && identifier(userId) && identifier(sessionId),'AUTH_REQUIRED');
  demand(typeof digest==='string' && /^[a-f0-9]{64}$/.test(digest),'INTERNAL_ERROR');
  return Object.freeze({userId,sessionId,digest});
}

/** A zero-row lock is absent identity; malformed results are always a fixed 500. */
function singleId(result: unknown, expected: string): boolean {
  try {
    demand(result!==null && typeof result==='object' && !Array.isArray(result),'INTERNAL_ERROR');
    const rows=own(result,'rows');demand(Array.isArray(rows),'INTERNAL_ERROR');
    const count=own(rows,'length');
    demand(typeof count==='number' && Number.isSafeInteger(count) && count>=0 && count<=1,'INTERNAL_ERROR');
    if (count===0) return false;
    const value=fields(own(rows,'0'),['id']);
    demand(identifier(value.id) && value.id===expected,'INTERNAL_ERROR');
    return true;
  } catch {throw new DomainError('INTERNAL_ERROR');}
}

function timestamp(value: unknown): value is number {
  return typeof value==='number' && Number.isSafeInteger(value) && Math.abs(value)<=8640000000000000;
}

function appendValues(record: unknown, ownerId: string): {id: string; values: string[]} {
  try {
    const row=fields(record,APPEND_FIELDS,true);
    const id=row.id,owner=row.ownerId,sequence=row.sequence,scope=row.scope,granted=row.granted;
    const createdAt=row.createdAt,revokedAt=row.revokedAt,expiresAt=row.expiresAt;
    demand(identifier(id) && identifier(owner) && owner===ownerId,'INTERNAL_ERROR');
    demand(typeof sequence==='number' && Number.isSafeInteger(sequence) && sequence>=1,'INTERNAL_ERROR');
    demand(scope==='cloud-save' || scope==='ai-analysis','INTERNAL_ERROR');
    demand(typeof granted==='boolean' && timestamp(createdAt) && expiresAt===null,'INTERNAL_ERROR');
    demand(revokedAt===null || timestamp(revokedAt),'INTERNAL_ERROR');
    demand(granted ? revokedAt===null : revokedAt===createdAt,'INTERNAL_ERROR');
    const created=Date.prototype.toISOString.call(new Date(createdAt));
    const revoked=revokedAt===null ? '' : Date.prototype.toISOString.call(new Date(revokedAt));
    return {id,values:[id,owner,String(sequence),scope,granted?'true':'false',created,revoked]};
  } catch {throw new DomainError('INTERNAL_ERROR');}
}

/** Explicit Pool only. Construction is inert; this module neither connects nor retries on its own. */
export function createPgConsentTransactions(pool: ConsentPool): ConsentTransactions {
  return Object.freeze({
    async withTransaction<T>(work: (transaction: ConsentWriteTransaction)=>Promise<T>): Promise<T> {
      demand(typeof work==='function','INTERNAL_ERROR');
      const client: ConsentClient=await pool.connect();
      let begun=false,active=false,locked=false,pending=0,failed=false,operationFailed=false;
      let binding: Identity | null=null,operationError: unknown,discard: Error | undefined;
      const open=():void=>{demand(active,'INTERNAL_ERROR');};
      const bound=():Identity=>{open();demand(locked && binding!==null,'INTERNAL_ERROR');return binding;};
      // Every capability checks its lease before another query and again after an await.
      const port: QueryPort={async query(text: string,values: string[]) {
        open();const result=await client.query(text,values);open();return result;
      }};
      function invoke<R>(action: ()=>Promise<R>): Promise<R> {
        const task=(async()=>{
          open();demand(!operationFailed,'INTERNAL_ERROR');pending+=1;
          try {return await action();}
          catch (error) {if (!operationFailed) {operationFailed=true;operationError=error;}throw error;}
          finally {pending-=1;}
        })();
        // Observe a fire-and-forget rejection without changing the Promise returned to its caller.
        void task.catch(()=>{});
        return task;
      }
      const sessions=createPgSessionReader(port),consents=createPgConsentReader(port);
      const transaction: ConsentWriteTransaction=Object.freeze({
        lockIdentity(actor: Principal,digest: string): Promise<void> {
          return invoke(async()=>{
            const requested=identity(actor,digest);
            if (binding!==null) {
              demand(binding.userId===requested.userId && binding.sessionId===requested.sessionId && binding.digest===requested.digest,'INTERNAL_ERROR');
              demand(locked,'INTERNAL_ERROR');return;
            }
            binding=requested;
            demand(singleId(await port.query(LOCK_OWNER,[requested.userId]),requested.userId),'AUTH_REQUIRED');
            demand(singleId(await port.query(LOCK_SESSION,[requested.sessionId,requested.userId,requested.digest]),requested.sessionId),'AUTH_REQUIRED');
            open();locked=true;
          });
        },
        sessionReader:Object.freeze({
          findByTokenDigest(digest: string): Promise<unknown> {
            return invoke(async()=>{
              const actor=bound();demand(digest===actor.digest,'INTERNAL_ERROR');
              const result=await sessions.findByTokenDigest(digest);
              if (result!==null) {
                const row=fields(result,['id','ownerId']);
                demand(row.id===actor.sessionId && row.ownerId===actor.userId,'INTERNAL_ERROR');
              }
              return result;
            });
          },
        }),
        consentReader:Object.freeze({
          findLatestForOwner(ownerId: string): Promise<unknown> {
            return invoke(async()=>{
              const actor=bound();demand(ownerId===actor.userId,'INTERNAL_ERROR');
              return consents.findLatestForOwner(ownerId);
            });
          },
        }),
        append(record: ConsentAppend): Promise<void> {
          return invoke(async()=>{
            const actor=bound(),prepared=appendValues(record,actor.userId);
            demand(singleId(await port.query(INSERT,prepared.values),prepared.id),'INTERNAL_ERROR');
          });
        },
      });
      try {
        await client.query(BEGIN,[]);begun=true;active=true;
        let result: T;
        try {result=await work(transaction);} finally {active=false;}
        demand(pending===0,'INTERNAL_ERROR');
        if (operationFailed) throw operationError;
        // A COMMIT transport failure can have an uncertain outcome. Do not retry or rewrite it.
        await client.query('COMMIT',[]);begun=false;
        return result;
      } catch (error) {
        active=false;failed=true;
        if (begun) {
          try {await client.query('ROLLBACK',[]);} catch {
            discard=new DomainError('INTERNAL_ERROR');throw discard;
          }
        }
        throw error;
      } finally {
        active=false;
        try {if (discard===undefined) client.release();else client.release(discard);}
        catch {if (!failed) throw new DomainError('INTERNAL_ERROR');}
      }
    },
  });
}
