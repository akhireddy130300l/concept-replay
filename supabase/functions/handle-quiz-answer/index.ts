import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { openCapability, escapeHtml, privateHtmlHeaders } from "../_shared/secure-capability.ts";

const QuizSchema = z.object({ uid: z.string().uuid(), tid: z.string().uuid(), qid: z.string().uuid(),
  question: z.string().min(1).max(2000), selected: z.string().min(1).max(1000), correct: z.string().min(1).max(1000) });
const medals: Record<string, string> = { Bronze: "🥉", Silver: "🥈", Gold: "🥇", Platinum: "💎", Diamond: "💠", Crown: "👑", Ace: "🏆", Conqueror: "⚔️" };
Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const reply = (message: string, status = 200, ok = false, stats: unknown = null, answered = false) =>
    new Response(getResultPage(message, ok, stats, answered), { status, headers: { ...corsHeaders, ...privateHtmlHeaders } });
  if (req.method !== "GET") return reply("Method not allowed", 405);
  const secret = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const payload = await openCapability(new URL(req.url).searchParams.get("token") ?? "", secret, "email-quiz-v1");
  const parsed = QuizSchema.safeParse(payload);
  if (!parsed.success) return reply("This quiz link is expired or invalid. Please use a new reminder email.", 403);
  const q = parsed.data;
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, secret);
  const { data, error } = await admin.rpc("record_verified_email_quiz", { p_user_id: q.uid, p_topic_id: q.tid,
    p_quiz_id: q.qid, p_question: q.question, p_selected: q.selected, p_correct: q.correct });
  if (error) return reply("Unable to record this answer. Please try again later.", 503);
  if (!data?.ok) return reply("This topic is no longer available.", 404);
  if (data.already_answered) return reply("You already answered this quiz!", 200, false, null, true);
  const ok = q.selected === q.correct;
  return reply(ok ? "Correct! 🎉" : `The answer was: ${q.correct}`, 200, ok,
    { ...data.rewards, pointsEarned: data.points, medal: medals[data.rewards.rank] ?? "🥉" });
});

function getResultPage(message: string, isCorrect: boolean, stats: any, alreadyAnswered = false) {
  const bgColor = alreadyAnswered ? "#fef3c7" : isCorrect ? "#d1fae5" : "#fee2e2";
  const textColor = alreadyAnswered ? "#92400e" : isCorrect ? "#065f46" : "#991b1b";
  const emoji = alreadyAnswered ? "⏰" : isCorrect ? "🏆" : "📚";

  return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Quiz Result - LearnLoop</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 500px; margin: 40px auto; padding: 20px; text-align: center;">
  <div style="background: ${bgColor}; border-radius: 16px; padding: 40px 24px; margin-bottom: 24px;">
    <div style="font-size: 64px; margin-bottom: 16px;">${emoji}</div>
    <h1 style="color: ${textColor}; font-size: 24px; margin: 0 0 8px 0;">${escapeHtml(message)}</h1>
    ${stats ? `
      <div style="margin-top: 24px; padding: 20px; background: white; border-radius: 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.08);">
        <p style="margin: 0 0 8px 0; font-size: 18px;">${escapeHtml(stats.medal || "🥉")} <strong>Rank: ${escapeHtml(stats.rank)}</strong></p>
        <p style="margin: 0 0 4px 0; color: #6b7280;">+${escapeHtml(stats.pointsEarned)} points earned</p>
        <p style="margin: 0 0 4px 0; color: #6b7280;">Total: <strong>${escapeHtml(stats.total_points)} pts</strong></p>
        <p style="margin: 0; color: #6b7280;">🔥 Streak: <strong>${escapeHtml(stats.current_streak)} day(s)</strong></p>
      </div>
    ` : ""}
  </div>
  <p style="color: #6b7280; font-size: 14px;">Keep learning with <strong style="color: #0891b2;">LearnLoop</strong> 🧠</p>
</body>
</html>`;
}
