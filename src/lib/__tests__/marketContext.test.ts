import { describe, expect, it } from "vitest";
import { marketContextForDate } from "../../../supabase/functions/_shared/market-context";

function series(prices: number[]) {
  return { timestamps: prices.map((_, i) => Date.parse(`2026-12-${String(i + 1).padStart(2, "0")}T20:00:00Z`) / 1000), closes: prices };
}
describe("market context", () => {
  it("uses exactly twenty prior sessions and excludes same-day and future prices", () => {
    const result = marketContextForDate("2026-12-22", series([...Array(20).fill(100), 104, 50, 25]), series([...Array(21).fill(20), 99, 80]));
    expect(result?.broad_market_label).toBe("bull");
    expect(result?.spy_return_20d).toBeCloseTo(4);
    expect(result?.vix_level).toBe(20);
    expect(result?.metadata.as_of_date).toBe("2026-12-21");
  });
  it("classifies bearish and high-volatility evidence", () => {
    const result = marketContextForDate("2026-12-22", series([...Array(20).fill(100), 96]), series(Array(21).fill(31)));
    expect(result?.broad_market_label).toBe("bear");
    expect(result?.volatility_label).toBe("high_volatility");
  });
  it("classifies sideways and low-volatility evidence", () => {
    const result = marketContextForDate("2026-12-22", series(Array(21).fill(100)), series(Array(21).fill(14)));
    expect(result?.broad_market_label).toBe("sideways");
    expect(result?.volatility_label).toBe("low_volatility");
  });
  it("leaves insufficient or unavailable evidence unknown", () => {
    expect(marketContextForDate("2026-12-21", series(Array(20).fill(100)), series([20]))).toBeNull();
    expect(marketContextForDate("2026-12-21", series(Array(21).fill(100)), series([]))).toBeNull();
  });
  it("allows recent holiday evidence but refuses stale evidence", () => {
    const spy = series(Array(21).fill(100)), vix = series(Array(21).fill(20));
    expect(marketContextForDate("2026-12-24", spy, vix)?.metadata.as_of_date).toBe("2026-12-21");
    expect(marketContextForDate("2026-12-27", spy, vix)).toBeNull();
  });
});