// Direct Gemini only; routing follows the requested feature, not caller labels.
export const GEMINI_TEXT_MODEL = "gemini-3.5-flash-lite";
export const GEMINI_SEARCH_MODEL = "gemini-2.5-flash-lite";

export function geminiModelFor(search = false): string {
  return search ? GEMINI_SEARCH_MODEL : GEMINI_TEXT_MODEL;
}

// Gemini 3 uses different thinking controls. Do not send the 2.5 budget to it.
export function geminiThinkingFor(search = false) {
  return search ? { thinkingConfig: { thinkingBudget: 0 } } : {};
}