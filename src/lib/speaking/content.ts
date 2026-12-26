// Shared speaking types and public warmups only; full presets stay on the server.
export type SpeakingMode =
  | "Sales Mode"
  | "Tech Lead Mode"
  | "Marketing Mode"
  | "Public Leader Mode"
  | "Executive Mode"
  | "Daily Charisma Mode"
  | "Friends & Jokes Mode";

export const ALL_MODES: SpeakingMode[] = [
  "Sales Mode","Tech Lead Mode","Marketing Mode","Public Leader Mode",
  "Executive Mode","Daily Charisma Mode","Friends & Jokes Mode",
];

export const MODE_DESCRIPTIONS: Record<SpeakingMode, string> = {
  "Sales Mode": "Pitch ideas, explain value, handle objections, and close with confidence.",
  "Tech Lead Mode": "Explain technical topics simply, give project updates, and lead meetings.",
  "Marketing Mode": "Create excitement, explain benefits, and make ideas memorable.",
  "Public Leader Mode": "Motivational speaking, vision, and public-speaking presence.",
  "Executive Mode": "Concise updates, decisions, risks, and strategic communication.",
  "Daily Charisma Mode": "Casual confidence, storytelling, humor, and social conversation.",
  "Friends & Jokes Mode": "Playful timing, punchlines, teasing, roast-style banter, and being genuinely funny with friends.",
};

export const WARMUPS: string[] = [
  "I will speak clearly, calmly, and confidently.",
  "I will organize my thoughts before speaking.",
  "I will sound natural, not memorized.",
  "My voice carries the weight of someone who has thought this through.",
  "I will pause where it matters and land each idea.",
  "I will lead the room with steady energy.",
  "I will be brief, specific, and useful.",
  "I will speak like the person making the decision.",
];

export type Scenario = {
  id: string;
  title: string;
  mode: SpeakingMode;
  scene: string;
  your_role: string;
  audience: string;
  audience_mindset: string;
  what_just_happened: string;
  pressure: string;
  objection_or_question: string;
  your_goal: string;
  speaking_structure: string;
  your_task: string;
  success_criteria: string;
  round_1_prompt: string;
  round_2_pressure_prompt: string;
  round_3_close_prompt: string;
  strong_example_round_1: string;
  strong_example_round_2: string;
  strong_example_round_3: string;
  round2_pressure_prompt: string;
  round3_close_prompt: string;
};

export function dayOfYear(d: Date = new Date()): number {
  const start = Date.UTC(d.getUTCFullYear(), 0, 0);
  const diff = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - start;
  return Math.floor(diff / 86400000);
}
export function todaysMode(d: Date = new Date()): SpeakingMode {
  return ALL_MODES[dayOfYear(d) % ALL_MODES.length];
}
export function todaysWarmups(d: Date = new Date()): string[] {
  const i = dayOfYear(d);
  return [WARMUPS[i % WARMUPS.length], WARMUPS[(i + 3) % WARMUPS.length], WARMUPS[(i + 5) % WARMUPS.length]];
}
// Empty loading state only. Preset scenario content is returned after server-side sign-in verification.
export function pickScenarioForMode(mode: SpeakingMode): Scenario {
  return { id:'loading', title:'Scenario unavailable — try refreshing', mode,
    scene:'',your_role:'',audience:'',audience_mindset:'',what_just_happened:'',pressure:'',objection_or_question:'',
    your_goal:'',speaking_structure:'',your_task:'',success_criteria:'',round_1_prompt:'',round_2_pressure_prompt:'',
    round_3_close_prompt:'',strong_example_round_1:'',strong_example_round_2:'',strong_example_round_3:'',
    round2_pressure_prompt:'',round3_close_prompt:'' };
}

export type SpeakingFeedback = {
  corrected: string;
  natural: string;
  powerful: string;
  role_style: string;
  did_well: string[];
  weak_phrases: string[];
  stronger_phrases: string[];
  filler_issues: string;
  scores: {
    clarity: number;
    confidence: number;
    persuasion: number;
    structure: number;
    executive_presence: number;
  };
  tomorrows_drill: string;
  main_weakness?: string;
  improvement_target_met?: "met" | "partial" | "missed";
  target_evaluated?: string;
  meaningful_attempt?: boolean;
  hard_truth?: string;
  what_to_fix?: string[];
  weakest_round?: 1 | 2 | 3 | null;
  retry_instruction?: string;
  phrase_to_stop_using?: string;
  phrase_to_use_tomorrow?: string;
  power_habit?: string;
  pace_verdict?: "too slow" | "slightly slow" | "ideal" | "slightly fast" | "too fast" | string;
  pace_wpm?: number;
  pause_verdict?: "too short" | "natural" | "too long" | string;
  filler_count?: number;
};
