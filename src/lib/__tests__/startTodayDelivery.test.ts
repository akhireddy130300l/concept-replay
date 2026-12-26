import { it, expect } from 'vitest';
import { deliverStableBatch } from '../../../supabase/functions/_shared/start-today-delivery';
it('retries the exact saved batch and only marks provider-accepted delivery',async()=>{
 let saved: {payload:unknown; accepted_at:string|null}|null=null;
 const sent:string[]=[];
 const store={async load(){return saved;},async save(payload:unknown){saved={payload,accepted_at:null};},async accept(){saved!.accepted_at='accepted';}};
 const send=async(_url:unknown,init:any)=>{sent.push(init.body); return new Response('',{status:sent.length===1?503:200});};
 const base={key:'day-owner',apiKey:'test-only',store,send:send as typeof fetch};
 expect(await deliverStableBatch({...base,payload:{html:'original'}})).toBe(false);
 expect(saved!.accepted_at).toBeNull();
 expect(await deliverStableBatch({...base,payload:{html:'different-new-token'}})).toBe(true);
 expect(sent).toEqual(['{"html":"original"}','{"html":"original"}']);
 expect(await deliverStableBatch({...base,payload:{html:'third'}})).toBe(true);
 expect(sent).toHaveLength(2);
});
