export type PracticePhrase = {
  id: string; word: string; meaning: string | null; pronunciation: string;
  sentence: string; sent_for: string; created_at: string;
};

// Exact phrase recall, forgiving casing, punctuation, contractions, and spacing only.
export function normalizePracticeAnswer(value: string): string {
  return value.normalize("NFKC").toLowerCase().replace(/[’‘]/g, "'")
    .replace(/['.,!?;:"“”]/g, "").replace(/[-–—]/g, " ").replace(/\s+/g, " ").trim();
}
export function isPracticeAnswer(answer: string, phrase: string): boolean {
  const expected = normalizePracticeAnswer(phrase);
  return expected.length > 0 && normalizePracticeAnswer(answer) === expected;
}
export function practicePrompt(sentence: string, phrase: string): string | null {
  const escaped = phrase.trim().split(/\s+/).map(part => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/[’']/g, "[’']")).join("\\s+");
  if (!escaped) return null;
  const pattern = new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, "giu");
  return pattern.test(sentence) ? sentence.replace(pattern, "______") : null;
}
export function makePracticeChallenge(row: PracticePhrase) {
  return { id: row.id, phrase: row.word, hint: row.meaning ?? "Recall the phrase from your email", pronunciation: row.pronunciation,
    prompt: practicePrompt(row.sentence, row.word), sentence: row.sentence, learningDate: row.sent_for, deliveredAt: row.created_at };
}
