import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { openCapability } from '../_shared/secure-capability.ts';
const schema = z.discriminatedUnion('kind', [
  z.object({ uid: z.string().uuid(), kind: z.literal('word'), id: z.string().uuid() }),
  z.object({ uid: z.string().uuid(), kind: z.literal('recap'), id: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }),
]);
Deno.serve(async req => {
  const headers = { ...corsHeaders, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff' };
  if (req.method === 'OPTIONS') return new Response('ok', { headers });
  const fail = (status: number) => new Response('This recording is unavailable. Open the app to check your access.', { status, headers });
  if (req.method !== 'GET') return fail(405);
  const secret = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const parsed = schema.safeParse(await openCapability(new URL(req.url).searchParams.get('token') ?? '', secret, 'learning-media-v1'));
  if (!parsed.success) return fail(403);
  const { uid, kind, id } = parsed.data;
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, secret);
  const { data: access, error } = await admin.from('portfolio_feature_access').select('enabled').eq('user_id', uid).maybeSingle();
  if (error || !access?.enabled) return fail(403);
  const { data: row, error: rowError } = kind === 'word'
    ? await admin.from('american_word_emails').select('id').eq('id', id).maybeSingle()
    : await admin.from('american_word_recaps').select('sent_for').eq('sent_for', id).maybeSingle();
  if (rowError || !row) return fail(404);
  const path = kind === 'word' ? `${id}.wav` : `recap-${id}.wav`;
  const result = await admin.storage.from('word-audio').download(path);
  if (result.error || !result.data) return fail(404);
  return new Response(result.data, { headers: { ...headers, 'Content-Type': 'audio/wav' } });
});
