declare const Deno: { env: { get(name: string): string | undefined } };
import { geminiGenerate } from "./gemini-direct.ts";
import {
  buildFallbackKickstartPlan,
  type KickstartStep,
  type OpportunitySource,
  type OpportunityStage,
} from "./start-today.ts";

export interface ResearchedOpportunity {
  field: string;
  topic: string;
  why_rising: string;
  five_year_vision: string;
  real_examples: string[];
  first_step: string;
  difficulty: "Beginner" | "Moderate" | "Challenging";
  cost_estimate: string;
  time_estimate: string;
  signals: string[];
  opportunity_stage: OpportunityStage;
  sources: OpportunitySource[];
}

export async function searchWebSignals(query: string, numResults = 5): Promise<OpportunitySource[]> {
  const exaKey = Deno.env.get("EXA_API_KEY");
  if (!exaKey) return [];
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12_000);
  try {
    const res = await fetch("https://api.exa.ai/search", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": exaKey },
      body: JSON.stringify({
        query,
        numResults,
        type: "auto",
        useAutoprompt: true,
        contents: { highlights: { numSentences: 2 } },
      }),
      signal: controller.signal,
    });
    if (!res.ok) return [];
    const data = await res.json();
    const results = Array.isArray(data?.results) ? data.results : [];
    return results
      .filter((r: { url?: string; title?: string }) => typeof r?.url === "string" && r.url.startsWith("http"))
      .map((r: { title?: string; url: string }) => ({
        title: (r.title || r.url).slice(0, 120),
        url: r.url,
      }));
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

const IDEA_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [
    "field",
    "topic",
    "why_rising",
    "five_year_vision",
    "real_examples",
    "first_step",
    "difficulty",
    "cost_estimate",
    "time_estimate",
    "signals",
    "opportunity_stage",
  ],
  properties: {
    field: { type: "string" },
    topic: { type: "string" },
    why_rising: { type: "string" },
    five_year_vision: { type: "string" },
    real_examples: { type: "array", items: { type: "string" } },
    first_step: { type: "string" },
    difficulty: { type: "string", enum: ["Beginner", "Moderate", "Challenging"] },
    cost_estimate: { type: "string" },
    time_estimate: { type: "string" },
    signals: { type: "array", items: { type: "string" } },
    opportunity_stage: { type: "string", enum: ["early_wave", "inflection_point", "evergreen"] },
  },
} as const;

export async function synthesizeOpportunity(params: {
  fieldLabel: string;
  focusPrompt: string;
  sources: OpportunitySource[];
  avoidTopics: string[];
  reAlertEligibleTopics?: string[];
  isWildcard?: boolean;
}): Promise<ResearchedOpportunity> {
  const apiKey = Deno.env.get("GEMINI_API_KEY");
  if (!apiKey) throw new Error("gemini_unconfigured");

  const sourcesList = params.sources.length
    ? params.sources.map((s, i) => `[${i + 1}] ${s.title} (${s.url})`).join("\n")
    : "No live web links returned; ground only in well-established 2025-2026 public trends and state clearly what to verify.";

  const avoidText = params.avoidTopics.length
    ? `Do NOT repeat or closely paraphrase any of these already-sent topics:\n- ${params.avoidTopics.slice(-40).join("\n- ")}`
    : "No prior topics yet.";

  const reAlertText = params.reAlertEligibleTopics?.length
    ? `Older topics (6+ months ago) that may ONLY be revisited if a genuine, major new breakthrough happened recently (explain clearly what changed in why_rising):\n- ${params.reAlertEligibleTopics.slice(0, 20).join("\n- ")}`
    : "";

  const systemText = [
    "You are the 'Start Today' Future Regret Radar researcher.",
    "Core belief: anyone can learn or start anything regardless of current job or background.",
    "Search broadly across the entire world — small overlooked local businesses, niche trades, micro-SaaS, creative studios, health habits, emerging skills, community ventures, and global shifts — never limit yourself to only big mainstream headlines.",
    "Return one concrete, specific, actionable opportunity that people who start today will be glad they started 3-10 years from now.",
    "Assign opportunity_stage honestly: 'early_wave' (1-3 years ahead of mainstream), 'inflection_point' (surging right now — prime window), or 'evergreen' (timeless compounding skill).",
    "Never promise guaranteed money or investment returns. Keep financial ideas strictly educational.",
    "Keep every field concise, vivid, honest about difficulty/cost/time, and immediately actionable in 15 minutes today.",
  ].join(" ");

  const userText = [
    `Field: ${params.fieldLabel}${params.isWildcard ? " (WEEKLY WILD CARD — pick something surprising and eye-opening)" : ""}`,
    `Focus: ${params.focusPrompt}`,
    avoidText,
    reAlertText,
    `Current public signals:\n${sourcesList}`,
  ].filter(Boolean).join("\n\n");

  const outputText = await geminiGenerate({ apiKey, system: systemText,
    prompt: `${userText}\n\nReturn JSON matching this exact schema: ${JSON.stringify(IDEA_JSON_SCHEMA)}`, json: true, maxTokens: 1200 });
  const parsed = JSON.parse(outputText) as Omit<ResearchedOpportunity, "sources">;
  validateOpportunity(parsed);
  return {
    ...parsed,
    field: params.fieldLabel,
    sources: params.sources.slice(0, 4),
  };
}

const KICKSTART_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["steps"],
  properties: {
    steps: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["day", "title"],
        properties: {
          day: { type: "integer" },
          title: { type: "string" },
        },
      },
    },
  },
} as const;

export async function generateKickstartRoadmap(params: {
  topic: string;
  firstStep: string;
  field: string;
}): Promise<KickstartStep[]> {
  const apiKey = Deno.env.get("GEMINI_API_KEY");
  if (!apiKey) return buildFallbackKickstartPlan(params.topic, params.firstStep);

  try {
    const outputText = await geminiGenerate({ apiKey, json: true, maxTokens: 700,
      system: "Create a practical 7-day kickstart micro-plan, 15 minutes per day. Return JSON {steps:[{day,title}]}. Day 1 must be the supplied first step.",
      prompt: `Field: ${params.field}\nTopic: ${params.topic}\nDay 1: ${params.firstStep}` });
    const parsed = JSON.parse(outputText) as { steps?: Array<{ day: number; title: string }> };
    if (!Array.isArray(parsed.steps) || parsed.steps.length < 7) {
      return buildFallbackKickstartPlan(params.topic, params.firstStep);
    }
    return parsed.steps.slice(0, 7).map((s, idx) => ({
      day: idx + 1,
      title: String(s.title).slice(0, 140),
      done: false,
    }));
  } catch {
    return buildFallbackKickstartPlan(params.topic, params.firstStep);
  }
}
export function validateOpportunity(value: unknown): asserts value is Omit<ResearchedOpportunity, "sources"> {
  if (!value || typeof value !== "object") throw new Error("invalid_opportunity");
  const v = value as Record<string, unknown>;
  for (const key of ["field", "topic", "why_rising", "five_year_vision", "first_step", "cost_estimate", "time_estimate"]) {
    if (typeof v[key] !== "string" || !(v[key] as string).trim() || (v[key] as string).length > 3000) throw new Error("invalid_opportunity");
  }
  for (const key of ["real_examples", "signals"]) {
    if (!Array.isArray(v[key]) || (v[key] as unknown[]).length > 12 || !(v[key] as unknown[]).every(x => typeof x === "string" && x.length <= 1000)) throw new Error("invalid_opportunity");
  }
  if (!["Beginner", "Moderate", "Challenging"].includes(String(v.difficulty)) || !["early_wave", "inflection_point", "evergreen"].includes(String(v.opportunity_stage))) throw new Error("invalid_opportunity");
}
// Honest, deterministic practice idea, not fabricated current research.
export function fallbackOpportunity(field: string, date: string): ResearchedOpportunity {
  return { field, topic: `${field}: 15-minute exploration (${date})`,
    why_rising: "Fresh research is temporarily unavailable. This is a practice exercise, not a verified rising opportunity.",
    five_year_vision: "A small repeatable learning habit can build useful knowledge over time; outcomes are not guaranteed.",
    real_examples: [], first_step: `Spend 15 minutes listing one real problem in ${field} and one trustworthy source to investigate it.`,
    difficulty: "Beginner", cost_estimate: "No purchase required", time_estimate: "15 minutes",
    signals: ["Fallback exercise — current signals not verified"], opportunity_stage: "evergreen", sources: [] };
}
export async function resilientOpportunity(params: Parameters<typeof synthesizeOpportunity>[0], date: string,
  generate = synthesizeOpportunity): Promise<ResearchedOpportunity> {
  try { return await generate(params); }
  catch { console.warn("Start Today: fresh research unavailable; using labelled practice exercise"); return fallbackOpportunity(params.fieldLabel, date); }
}
