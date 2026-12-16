import { z } from "zod";

export const challengeSchema = z.object({
  id: z.string().min(1), phrase: z.string(), hint: z.string(), pronunciation: z.string(),
  prompt: z.string().nullable(), sentence: z.string(), deliveredAt: z.string(),
  learningDate: z.string(), isPreviousDay: z.boolean(), audioUrl: z.string().nullable(),
});
export type Challenge = z.infer<typeof challengeSchema>;

const PREFIX = "quick-english-cache:v1:";
export const PRACTICE_CACHE_MAX_AGE = 24 * 60 * 60 * 1000;
type CacheStorage = Pick<Storage, "getItem" | "setItem" | "removeItem" | "key" | "length">;
const entrySchema = z.object({ savedAt: z.number().finite(), challenge: challengeSchema });

function browserStorage(): CacheStorage | undefined {
  try { return typeof window === "undefined" ? undefined : window.localStorage; }
  catch { return undefined; }
}

export function clearPracticeCache(userId?: string, storage = browserStorage()) {
  try {
    if (userId) storage?.removeItem(PREFIX + userId);
    else if (storage) {
      for (let i = storage.length - 1; i >= 0; i--) {
        const key = storage.key(i);
        if (key?.startsWith(PREFIX)) storage.removeItem(key);
      }
    }
  } catch { /* Storage can be unavailable in private/restricted browsers. */ }
}

export function readPracticeCache(userId: string, storage = browserStorage(), now = Date.now()): Challenge | undefined {
  try {
    const raw = storage?.getItem(PREFIX + userId);
    if (!raw) return undefined;
    const entry = entrySchema.safeParse(JSON.parse(raw));
    if (!entry.success || now < entry.data.savedAt || now - entry.data.savedAt >= PRACTICE_CACHE_MAX_AGE) {
      clearPracticeCache(userId, storage);
      return undefined;
    }
    // Audio URLs are private and short-lived; only a fresh response can supply them.
    return { ...entry.data.challenge, audioUrl: null };
  } catch {
    clearPracticeCache(userId, storage);
    return undefined;
  }
}

export function writePracticeCache(userId: string, challenge: Challenge | null, storage = browserStorage(), now = Date.now()) {
  if (!challenge) { clearPracticeCache(userId, storage); return; }
  try {
    const parsed = challengeSchema.parse(challenge);
    storage?.setItem(PREFIX + userId, JSON.stringify({ savedAt: now, challenge: { ...parsed, audioUrl: null } }));
  } catch { /* A cache failure must never prevent practice. */ }
}