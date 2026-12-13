import { describe, expect, it } from "vitest";
import { EMAIL_CONTENT_LIMITS } from "../../../supabase/functions/send-american-word-email/email-template";

describe("short English content budget", () => {
  it("keeps generated review content plus the practice cue within 40 words", () => {
    const fixedPracticeWords = 6; // Say it; Say it your way.
    const budget = Object.values(EMAIL_CONTENT_LIMITS).reduce((total, value) => total + value, 0);
    expect(budget + fixedPracticeWords).toBeLessThanOrEqual(40);
  });
});