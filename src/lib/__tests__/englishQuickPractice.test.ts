import { describe, expect, it } from "vitest";
import { isPracticeAnswer, practicePrompt } from "../../../supabase/functions/_shared/english-quick-practice";
describe("quick English recall", () => {
  it("requires the whole phrase rather than a partial or unrelated answer", () => {
    expect(isPracticeAnswer("chip", "chip in")).toBe(false);
    expect(isPracticeAnswer("chips in", "chip in")).toBe(false);
    expect(isPracticeAnswer("", "chip in")).toBe(false);
    expect(isPracticeAnswer("I'll chip in ten bucks", "chip in")).toBe(false);
  });
  it("accepts case, punctuation, and spacing differences from typing or dictation", () => {
    expect(isPracticeAnswer("  CHIP   IN! ", "chip in")).toBe(true);
    expect(isPracticeAnswer("I’m tied up.", "I'm tied up")).toBe(true);
  });
  it("hides every complete phrase without removing parts of other words", () => {
    expect(practicePrompt("I'll chip in ten bucks; you can CHIP IN too.", "chip in")).toBe("I'll ______ ten bucks; you can ______ too.");
    expect(practicePrompt("The chipped paint is fine.", "chip")).toBe(null);
  });
  it("falls back to meaning recall when the example uses a different verb form", () => {
    expect(practicePrompt("She chipped in ten bucks.", "chip in")).toBe(null);
  });
  it("handles apostrophes and regex symbols as literal phrases", () => {
    expect(practicePrompt("I’m tied up today.", "I'm tied up")).toBe("______ today.");
    expect(practicePrompt("That is A+ work.", "A+")).toBe("That is ______ work.");
  });
});
