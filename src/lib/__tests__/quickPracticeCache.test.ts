import { describe, expect, it } from "vitest";
import { clearPracticeCache, PRACTICE_CACHE_MAX_AGE, readPracticeCache, writePracticeCache, type Challenge } from "../quickPracticeCache";

function storage() {
  const values = new Map<string, string>();
  return {
    get length() { return values.size; },
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
    key: (i: number) => [...values.keys()][i] ?? null,
  };
}
const phrase: Challenge = { id: "first", phrase: "figure it out", hint: "solve", pronunciation: "fig-yur it OUT",
  prompt: "Solve the problem", sentence: "We can figure it out.", deliveredAt: "2026-12-16T01:00:00Z",
  learningDate: "2026-12-15", isPreviousDay: false, audioUrl: "https://example.com/private-signed-audio" };

describe("disposable Quick English cache", () => {
  it("restores the last phrase but never persists signed audio URLs or completed state", () => {
    const s = storage();
    writePracticeCache("a", { ...phrase, complete: true } as Challenge, s, 100);
    expect(readPracticeCache("a", s, 101)).toEqual({ ...phrase, audioUrl: null });
    expect(s.getItem(s.key(0)!)).not.toContain("private-signed-audio");
    expect(s.getItem(s.key(0)!)).not.toContain("complete");
  });
  it("replaces the cached phrase when a new delivered word arrives", () => {
    const s = storage();
    writePracticeCache("a", phrase, s, 100);
    writePracticeCache("a", { ...phrase, id: "new", phrase: "pitch in" }, s, 200);
    expect(readPracticeCache("a", s, 201)?.id).toBe("new");
    expect(s.length).toBe(1);
  });
  it("never shares another account's phrase", () => {
    const s = storage();
    writePracticeCache("a", phrase, s, 100);
    expect(readPracticeCache("b", s, 101)).toBeUndefined();
  });
  it("drops expired or future-dated entries", () => {
    const s = storage();
    writePracticeCache("a", phrase, s, 100);
    expect(readPracticeCache("a", s, 100 + PRACTICE_CACHE_MAX_AGE)).toBeUndefined();
    expect(s.length).toBe(0);
    writePracticeCache("a", phrase, s, 200);
    expect(readPracticeCache("a", s, 100)).toBeUndefined();
  });
  it("ignores and removes corrupt or outdated cache shapes", () => {
    const s = storage();
    writePracticeCache("a", phrase, s, 100);
    const key = s.key(0)!;
    for (const value of ["broken JSON", JSON.stringify({ savedAt: 100, challenge: { id: "bad" } })]) {
      s.setItem(key, value);
      expect(readPracticeCache("a", s, 101)).toBeUndefined();
      expect(s.length).toBe(0);
    }
  });
  it("clears the cached phrase when the server says there is no delivered phrase", () => {
    const s = storage();
    writePracticeCache("a", phrase, s, 100);
    writePracticeCache("a", null, s, 101);
    expect(readPracticeCache("a", s, 102)).toBeUndefined();
  });
  it("clears only practice caches on sign-out, leaving unrelated browser data alone", () => {
    const s = storage();
    writePracticeCache("a", phrase, s, 100);
    writePracticeCache("b", phrase, s, 100);
    s.setItem("unrelated", "keep");
    clearPracticeCache(undefined, s);
    expect(s.length).toBe(1);
    expect(s.getItem("unrelated")).toBe("keep");
  });
  it("does not break practice when browser storage is blocked", () => {
    const s = storage();
    s.getItem = () => { throw new Error("blocked"); };
    s.setItem = () => { throw new Error("blocked"); };
    s.removeItem = () => { throw new Error("blocked"); };
    expect(() => writePracticeCache("a", phrase, s)).not.toThrow();
    expect(readPracticeCache("a", s)).toBeUndefined();
    expect(() => clearPracticeCache("a", s)).not.toThrow();
  });
});