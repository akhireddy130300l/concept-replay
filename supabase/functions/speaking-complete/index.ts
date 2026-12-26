import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { openCapability } from '../_shared/secure-capability.ts';
import { speakingDate,validSpeakingAttempt } from '../_shared/speaking-completion.ts';
const schema=z.object({uid:z.string().uuid(),timezone:z.string().max(100),session:z.object({
  session_date:z.string().regex(/^\d{4}-\d{2}-\d{2}$/), mode:z.string().min(1).max(100),
  scenario_title:z.string().min(1).max(500),scenario_prompt:z.string().max(2000),transcript:z.string().max(8000),
  rounds:z.object({opening:z.string().max(8000),pressure:z.string().max(8000),close:z.string().max(8000)}),
  improvement_target:z.string().max(1000),feedback:z.object({meaningful_attempt:z.boolean()}).passthrough(),
})});
Deno.serve(async req=> {
  const headers={...corsHeaders,'Content-Type':'application/json','Cache-Control':'no-store'};
  const reply=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers});
  if(req.method==='OPTIONS') return new Response('ok',{headers:corsHeaders});
  if(req.method!=='POST') return reply({error:'Method not allowed'},405);
  try {
    const url=Deno.env.get('SUPABASE_URL')!;
    const client=createClient(url,Deno.env.get('SUPABASE_ANON_KEY')!,{global:{headers:{Authorization:req.headers.get('Authorization')??''}}});
    const {data,error}=await client.auth.getUser();
    if(error||!data?.user) return reply({error:'Please sign in.'},401);
    const body=z.object({token:z.string().max(64000)}).safeParse(await req.json().catch(()=>null));
    if(!body.success) return reply({error:'Invalid practice token'},400);
    const secret=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const verified=schema.safeParse(await openCapability(body.data.token,secret,'speaking-completion-v1'));
    if(!verified.success || verified.data.uid!==data.user.id) return reply({error:'Invalid or expired practice token'},403);
    const p=verified.data;
    if(!validSpeakingAttempt(p.session.rounds,p.session.feedback)||p.session.session_date!==speakingDate(p.timezone))
      return reply({error:'Complete a new speaking practice today.'},403);
    const admin=createClient(url,secret);
    const result=await admin.rpc('record_verified_speaking_session',{p_user_id:p.uid,p_session:p.session});
    if(result.error) return reply({error:'Could not save practice. Please try again.'},503);
    return reply({state:result.data});
  } catch {return reply({error:'Could not save practice.'},503);}
});
