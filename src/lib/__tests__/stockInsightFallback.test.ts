import { afterEach, describe, expect, it, vi } from "vitest";
import { marketFallback } from "../../../supabase/functions/stock-ticker-insight/fallback";
afterEach(() => vi.unstubAllGlobals());
const now = Date.parse("2026-12-27T00:00:00Z");
function mockProvider(profile: unknown, quote: unknown, news: unknown) {
  const fetcher = vi.fn(async (url: URL) => Response.json(url.pathname.includes("profile2") ? profile : url.pathname.includes("quote") ? quote : news));
  vi.stubGlobal("fetch", fetcher);
  return fetcher;
}
describe("stock research market fallback", () => {
  it("returns real provider facts and dated safe source links without invented analysis", async () => {
    const fetcher = mockProvider({ ticker: "ARM", name: "Arm Holdings", currency: "USD" }, { c: 196.1, t: now / 1000 - 3600 }, [
      { headline: "Arm reports results", url: "https://reuters.com/arm", source: "Reuters", datetime: now / 1000 - 86400 },
      { headline: "Old", url: "https://reuters.com/old", datetime: now / 1000 - 30 * 86400 },
      { headline: "Unsafe", url: "javascript:alert(1)", datetime: now / 1000 - 86400 },
      { headline: "Future", url: "https://reuters.com/future", datetime: now / 1000 + 86400 },
    ]);
    const result = await marketFallback("ARM", "test-key", now);
    expect(result.company_name).toBe("Arm Holdings");
    expect(result.market_status.recent_movement).toContain("196.1 USD");
    expect(result.key_catalysts).toHaveLength(1);
    expect(result.summary).toContain("not an AI recommendation");
    expect(fetcher.mock.calls).toHaveLength(3);
  });
  it("rejects missing or mismatched tickers instead of inventing a company", async () => {
    for (const profile of [{}, { ticker: "AAPL", name: "Apple" }]) {
      mockProvider(profile, {}, []);
      await expect(marketFallback("P", "test-key", now)).rejects.toThrow("ticker_not_found");
    }
  });
  it("does not invent prices or news when those reads fail", async () => {
    vi.stubGlobal("fetch", vi.fn(async (url: URL) => url.pathname.includes("profile2") ? Response.json({ ticker: "ARM", name: "Arm Holdings" }) : new Response("unavailable", { status: 429 })));
    const result = await marketFallback("ARM", "test-key", now);
    expect(result.market_status.recent_movement).toBe("A verified quote is currently unavailable.");
    expect(result.key_catalysts).toEqual([]);
  });
});