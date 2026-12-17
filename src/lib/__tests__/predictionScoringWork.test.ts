import { describe, expect, it } from "vitest";
import { scoringGroups } from "../../../supabase/functions/score-prediction-outcomes/work";
const row = (id: string, ticker: string, date = "2026-11-24") => ({ id, ticker, prediction_date: date, training_example_id: null });
describe("bounded shared prediction scoring", () => {
  it("scores an identical stock/date once across versions", () => {
    expect(scoringGroups([row("1", "AAPL"), row("2", "AAPL"), row("3", "MSFT")]).map(r => r.id)).toEqual(["1", "3"]);
  });
  it("never combines different dates", () => {
    expect(scoringGroups([row("1", "AAPL"), row("2", "AAPL", "2026-11-25")])).toHaveLength(2);
  });
  it("bounds market requests while allowing dates for selected tickers", () => {
    expect(scoringGroups([row("1", "AAPL"), row("2", "MSFT"), row("3", "AAPL", "2026-11-25")], 1).map(r => r.id)).toEqual(["1", "3"]);
  });
  it("bounds writes even with many dates", () => {
    expect(scoringGroups([row("1", "AAPL"), row("2", "MSFT"), row("3", "NVDA")], 40, 2)).toHaveLength(2);
  });
});
