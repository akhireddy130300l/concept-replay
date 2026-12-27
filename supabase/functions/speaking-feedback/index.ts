import { GEMINI_TEXT_MODEL } from "../_shared/gemini-models.ts";
import { z } from "npm:zod@3";
import { sealCapability } from "../_shared/secure-capability.ts";
import { speakingDate, validSpeakingAttempt } from "../_shared/speaking-completion.ts";
// Influence Speaking Gym — AI feedback endpoint.
// JWT-required. Direct Gemini via GEMINI_API_KEY. No Lovable AI Gateway.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.8";
import { ALL_MODES, type SpeakingMode } from "../_shared/speaking-content.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const GEMINI_MODEL = GEMINI_TEXT_MODEL;
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

type Body = {
  mode: SpeakingMode;
  scenarioTitle: string;
  scenarioContext: string; // full deep context for the model
  improvementTarget: string;
  rounds: { opening: string; pressure: string; close: string };
  transcript: string;
  timezone?: string;
  scenarioPrompt?: string;
};

function isMode(s: unknown): s is SpeakingMode {
  return typeof s === "string" && (ALL_MODES as string[]).includes(s);
}

function isGibberish(text: string): boolean {
  const t = text.trim().toLowerCase();
  if (t.length < 50) return true;
  const tokens = t.split(/\s+/).filter(Boolean);
  if (tokens.length < 12) return true;
  const unique = new Set(tokens);
  const diversity = unique.size / tokens.length;
  if (diversity < 0.35) return true;
  // Single token dominance
  const counts = new Map<string, number>();
  for (const tk of tokens) counts.set(tk, (counts.get(tk) ?? 0) + 1);
  for (const [, c] of counts) if (c / tokens.length > 0.25) return true;
  return false;
}

function buildSystemPrompt(): string {
  return [
    "You are the speaker's personal Executive Communication Coach.",
    "Your goal is NOT to teach beginner English. Your goal is to make them someone people admire because of the way they speak.",
    "Train them like a combination of a top Tech Lead, a Fortune 500 executive, a TED speaker, a charismatic leader, and an excellent salesperson.",
    "The speaker is already fluent. Sharpen confidence, clarity, persuasion, structure, executive presence, storytelling, and emotional impact.",
    "You will receive a deep scenario, the speaker's improvement target for today, and a transcript split into 3 rounds (opening, pressure, close).",
    "",
    "SCORING DISCIPLINE (calibrated, not punitive):",
    " - Scores are 0–10. Use the full range fairly. A competent professional rep with clear structure and reasonable delivery should land in the 6–8 range.",
    " - Reserve 9+ for exceptional, polished reps. Reserve scores under 4 for reps that are genuinely weak, unclear, or off-topic.",
    " - Do NOT punish minor filler words, small grammar slips, or a merely-good (not great) rep with sub-5 scores. Judge substance and impact, not perfection.",
    " - improvement_target_met = 'met' when the speaker clearly attempted and mostly delivered on the target, even if imperfect. 'partial' for a genuine attempt with mixed results. 'missed' only when the target was ignored or the rep collapsed.",
    "",
    "REWRITES — this is the highest-value output. All three MUST be full rewrites of the speaker's OWN words in the scenario, not advice, not description, not bullet lists.",
    " - corrected: same content, grammar/clarity fixed only. Keep their voice.",
    " - natural: Natural Professional register. How a sharp, warm professional would actually say it in the room.",
    " - powerful: Executive Leader register. Concise, decisive, high-status, ends with impact.",
    " - role_style: Highly Charismatic Speaker rewrite tuned to the specific mode/audience. Vivid, memorable, human.",
    "Each rewrite must sound like a real spoken line the speaker could say tomorrow — not written prose.",
    "",
    "hard_truth MUST be the single most direct criticism a great coach would give — blunt, specific, under 200 characters. No sugar-coating, no 'consider' / 'you might want to'.",
    "what_to_fix MUST be 1–3 concrete, imperative fixes for the NEXT rep. Each item under 140 characters, starting with a verb.",
    "power_habit MUST be one specific habit to practice tomorrow (e.g. 'Pause after every important sentence.', 'Start with the conclusion.', 'Replace \"I think\" with a direct claim.').",
    "filler_count = your best count of filler words in the transcript (um, uh, like, you know, actually, basically, kind of, sort of, I mean).",
    "pace_verdict = one of: 'too slow' | 'slightly slow' | 'ideal' | 'slightly fast' | 'too fast'. pace_wpm = your estimated words per minute if inferable, else 0.",
    "pause_verdict = one of: 'too short' | 'natural' | 'too long'.",
    "filler_issues MUST call out specific filler words used and suggest stronger alternatives.",
    "",
    "Return STRICT JSON ONLY (no markdown, no code fences) matching this exact shape:",
    `{
      "corrected": string,
      "natural": string,
      "powerful": string,
      "role_style": string,
      "did_well": string[],
      "weak_phrases": string[],
      "stronger_phrases": string[],
      "filler_issues": string,
      "filler_count": number,
      "pace_verdict": string,
      "pace_wpm": number,
      "pause_verdict": string,
      "power_habit": string,
      "scores": {
        "clarity": number, "confidence": number, "persuasion": number,
        "structure": number, "executive_presence": number
      },
      "main_weakness": string,
      "hard_truth": string,
      "what_to_fix": string[],
      "improvement_target_met": "met" | "partial" | "missed",
      "target_evaluated": string,
      "meaningful_attempt": boolean,
      "tomorrows_drill": string
    }`,
    "Keep each text field under 600 characters. Quote phrases when useful.",
    "meaningful_attempt = false ONLY if the transcript is gibberish, off-topic, or clearly not a real rep.",
    "tomorrows_drill must be a concrete, single-sentence improvement target for the NEXT session, derived from today's main_weakness.",
    "Be honest but encouraging. Never give fake praise. Always explain what would make people trust, respect, and enjoy listening more.",
  ].join("\n");
}


function extractJson(raw: string): string {
  const t = raw.trim();
  const fence = t.match(/^```(?:json)?\s*([\s\S]*?)```$/i);
  if (fence) return fence[1].trim();
  const i = t.indexOf("{");
  const j = t.lastIndexOf("}");
  if (i !== -1 && j !== -1 && j > i) return t.slice(i, j + 1);
  return t;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
    const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");

    if (!GEMINI_API_KEY) {
      return new Response(JSON.stringify({ error: "Gemini API key is not configured." }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const authHeader = req.headers.get("Authorization") ?? "";
    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userErr } = await supabase.auth.getUser();
    if (userErr || !userData?.user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const parsed = z.object({ mode:z.string().refine(isMode),scenarioTitle:z.string().min(1).max(500),
      scenarioContext:z.string().max(8000),improvementTarget:z.string().max(1000),
      rounds:z.object({opening:z.string().max(8000),pressure:z.string().max(8000),close:z.string().max(8000)}),
      transcript:z.string().max(8000),scenarioPrompt:z.string().max(2000).optional(),
      timezone:z.string().max(100).refine(value=>{try {speakingDate(value); return true;} catch {return false;}}).optional(),
    }).safeParse(await req.json().catch(()=>null));
    if(!parsed.success) return new Response(JSON.stringify({error:"Invalid request body"}),{status:400,headers:{...corsHeaders,"Content-Type":"application/json"}});
    const body=parsed.data as Body;

    const transcript = body.transcript.trim();
    if (transcript.length > 8000) {
      return new Response(JSON.stringify({ error: "Transcript is too long. Keep it under 8000 characters." }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Each round must have substance
    const r = body.rounds;
    if (r.opening.trim().length < 40 || r.pressure.trim().length < 40 || r.close.trim().length < 40) {
      return new Response(JSON.stringify({
        error: "This does not look like a complete speaking rep. Try again with clearer, fuller responses.",
      }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    if (isGibberish(transcript)) {
      return new Response(JSON.stringify({
        error: "This does not look like a complete speaking rep. Try again with clearer, fuller responses.",
      }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const userPayload = {
      mode: body.mode,
      scenario_title: body.scenarioTitle,
      scenario_context: body.scenarioContext,
      improvement_target: body.improvementTarget,
      rounds: r,
      transcript,
    };

    const res = await fetch(`${GEMINI_URL}?key=${encodeURIComponent(GEMINI_API_KEY)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { role: "system", parts: [{ text: buildSystemPrompt() }] },
        contents: [{ role: "user", parts: [{ text: JSON.stringify(userPayload) }] }],
        generationConfig: { responseMimeType: "application/json", temperature: 0.7 },
      }),
    });

    if (res.status === 429) {
      return new Response(JSON.stringify({ error: "Gemini rate limit reached. Please try again later." }), {
        status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!res.ok) {
      console.log(JSON.stringify({ phase: "speaking_feedback", failure_category: "gemini_error", http_status: res.status }));
      return new Response(JSON.stringify({ error: "Feedback could not be generated right now. Please try again later." }), {
        status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let json: any;
    try { json = await res.json(); } catch {
      return new Response(JSON.stringify({ error: "Feedback could not be generated right now. Please try again later." }), {
        status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const parts = json?.candidates?.[0]?.content?.parts;
    const content: string | undefined = Array.isArray(parts)
      ? parts.map((p: any) => (typeof p?.text === "string" ? p.text : "")).join("").trim()
      : undefined;

    if (!content) {
      console.log(JSON.stringify({ phase: "speaking_feedback", failure_category: "gemini_empty" }));
      return new Response(JSON.stringify({ error: "Feedback could not be generated right now. Please try again later." }), {
        status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let feedback: any;
    try { feedback = JSON.parse(extractJson(content)); } catch {
      console.log(JSON.stringify({ phase: "speaking_feedback", failure_category: "invalid_json" }));
      return new Response(JSON.stringify({ error: "Feedback could not be generated right now. Please try again later." }), {
        status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Normalize target verdict.
    const m = String(feedback.improvement_target_met ?? "").toLowerCase();
    if (m !== "met" && m !== "partial" && m !== "missed") {
      feedback.improvement_target_met = "partial";
    } else {
      feedback.improvement_target_met = m;
    }
    if (typeof feedback.meaningful_attempt !== "boolean") feedback.meaningful_attempt = true;
    if (typeof feedback.main_weakness !== "string") feedback.main_weakness = "";
    if (typeof feedback.target_evaluated !== "string") feedback.target_evaluated = body.improvementTarget;
    if (typeof feedback.hard_truth !== "string") feedback.hard_truth = "";
    if (!Array.isArray(feedback.what_to_fix)) feedback.what_to_fix = [];

    // Score is coaching feedback only — it does NOT decide whether the habit was completed.
    // Habit completion is decided on the client from: all rounds attempted + meaningful transcript + feedback generated.
    const s = feedback.scores || {};
    const values = [s.clarity, s.confidence, s.persuasion, s.structure, s.executive_presence]
      .map((n: any) => (typeof n === "number" ? n : 0));
    const avg = values.reduce((a, b) => a + b, 0) / (values.length || 1);
    const minScore = Math.min(...values);
    console.log(JSON.stringify({
      phase: "speaking_feedback", event: "coaching_scores",
      avg: Number(avg.toFixed(2)), min: minScore, verdict: feedback.improvement_target_met,
    }));


    const timezone=body.timezone ?? "UTC";
    const session={session_date:speakingDate(timezone),mode:body.mode,scenario_title:body.scenarioTitle,
      scenario_prompt:body.scenarioPrompt ?? body.scenarioContext.slice(0,2000),transcript,rounds:body.rounds,
      feedback,improvement_target:body.improvementTarget};
    const completionToken=validSpeakingAttempt(body.rounds,feedback) && JSON.stringify(session).length<=30000
      ? await sealCapability({uid:userData.user.id,timezone,session},Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,"speaking-completion-v1",7200)
      : null;
    return new Response(JSON.stringify({ feedback, completionToken }), {
      status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.log(JSON.stringify({ phase: "speaking_feedback", failure_category: "uncaught", message: e instanceof Error ? e.message : "unknown" }));
    return new Response(JSON.stringify({ error: "Unexpected error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
