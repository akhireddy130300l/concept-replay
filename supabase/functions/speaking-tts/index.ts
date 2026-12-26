// Authenticated direct Gemini speech; instructions are exclusively server-owned.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { speakingSpeechRequest, speechPcmToWav } from '../_shared/speaking-speech.ts';
const bodySchema = z.object({ text: z.string().trim().min(1).max(2000), voice: z.string().max(40).optional() });
Deno.serve(async req => {
  const headers = { ...corsHeaders, 'Cache-Control': 'no-store' };
  const json = (error: string, status: number) => new Response(JSON.stringify({ error }), { status, headers: { ...headers, 'Content-Type': 'application/json' } });
  if (req.method === 'OPTIONS') return new Response('ok', { headers });
  if (req.method !== 'POST') return json('Method not allowed',405);
  try {
    const client = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
    });
    const { data, error } = await client.auth.getUser();
    if (error || !data?.user) return json('Please sign in.',401);
    const parsed = bodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json('Text must contain 1–2000 characters.',400);
    const key = Deno.env.get('GEMINI_API_KEY');
    if (!key) return json('Speech is not configured.',503);
    const upstream = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${encodeURIComponent(key)}`, {
      method:'POST', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify(speakingSpeechRequest(parsed.data.text,parsed.data.voice)),
    });
    if (!upstream.ok) return json(upstream.status===429 ? 'Speech is temporarily busy. Try again later.' : 'Speech generation failed.',upstream.status===429 ? 429 : 502);
    const result = await upstream.json();
    const base64 = result?.candidates?.[0]?.content?.parts?.find((part: { inlineData?: { data?: string } }) => part.inlineData?.data)?.inlineData?.data;
    if (!base64) return json('No speech was returned.',502);
    return new Response(new Uint8Array(speechPcmToWav(base64)),{ headers:{ ...headers,'Content-Type':'audio/wav' } });
  } catch { return json('Speech generation failed.',502); }
});
