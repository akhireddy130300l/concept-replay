import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { easternLearningTime } from "../_shared/english-schedule.ts";
import { makePracticeChallenge } from "../_shared/english-quick-practice.ts";
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" },
});
Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const url = Deno.env.get("SUPABASE_URL"), key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) return json({ error: "Practice is temporarily unavailable" }, 503);
  const admin = createClient(url, key, { auth: { persistSession: false } });
  const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return json({ error: "Sign in to practice" }, 401);
  try {
    const { data: auth, error: authError } = await admin.auth.getUser(token);
    if (authError || !auth.user) return json({ error: "Please sign in again" }, 401);
    const parsed = z.object({ action: z.literal("latest") }).strict().safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: "Invalid practice request" }, 400);
    const { data: access, error: accessError } = await admin.from("portfolio_feature_access").select("enabled").eq("user_id", auth.user.id).maybeSingle();
    if (accessError) throw accessError;
    if (!access?.enabled) return json({ error: "English email access is not enabled for this account" }, 403);
    const today = easternLearningTime().date;
    const { data: row, error } = await admin.from("american_word_emails")
      .select("id,word,meaning,pronunciation,sentence,sent_for,created_at")
      .eq("sent_ok", true).lte("sent_for", today).order("sent_for", { ascending: false })
      .order("et_hour", { ascending: false }).order("id").limit(1).maybeSingle();
    if (error) throw error;
    if (!row) return json({ challenge: null });
    // Signing an existing object never invokes speech generation or uploads new audio.
    const signed = await admin.storage.from("word-audio").createSignedUrl(`${row.id}.wav`, 900);
    return json({ challenge: { ...makePracticeChallenge(row), isPreviousDay: row.sent_for !== today,
      audioUrl: signed.error ? null : signed.data.signedUrl } });
  } catch { return json({ error: "Could not load your phrase. Your email schedule is unchanged." }, 503); }
});
