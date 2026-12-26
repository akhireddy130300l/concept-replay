import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { ALL_MODES, pickScenarioForMode, type SpeakingMode } from '../_shared/speaking-content.ts';
Deno.serve(async req => {
  const headers = { ...corsHeaders, 'Content-Type':'application/json','Cache-Control':'no-store' };
  const reply = (data: unknown,status=200) => new Response(JSON.stringify(data),{status,headers});
  if(req.method==='OPTIONS') return new Response('ok',{headers:corsHeaders});
  if(req.method!=='POST') return reply({error:'Method not allowed'},405);
  const client=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_ANON_KEY')!,{
    global:{headers:{Authorization:req.headers.get('Authorization')??''}},
  });
  const {data,error}=await client.auth.getUser();
  if(error||!data?.user) return reply({error:'Please sign in.'},401);
  const parsed=z.object({mode:z.string().refine(s=>ALL_MODES.includes(s as SpeakingMode))}).safeParse(await req.json().catch(()=>null));
  if(!parsed.success) return reply({error:'Invalid mode'},400);
  return reply({scenario:pickScenarioForMode(parsed.data.mode as SpeakingMode)});
});
