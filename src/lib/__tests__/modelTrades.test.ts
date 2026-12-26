import { describe, expect, it } from "vitest";
import { summarizeConsensus, verifiedTradePrices } from "../../../supabase/functions/_shared/model-trades";

const models = ["catboost", "xgboost", "lightgbm", "consensus_ensemble"].map((algorithm, i) => ({ id: String(i), algorithm }));
const row = (id: string, probability: number, ticker = "NVDA") => ({ id, model_version_id: id, predicted_probability: probability, ticker });

describe("independent model consensus", () => {
  it("requires at least three independent algorithms above 65 percent", () => {
    expect(summarizeConsensus(models, [row("0", 0.7), row("1", 0.8), row("2", 0.65)])).toEqual([]);
    const picks = summarizeConsensus(models, [row("0", 0.7), row("1", 0.8), row("2", 0.75)]);
    expect(picks[0].agreeingModels).toBe(3);
    expect(picks[0].totalModels).toBe(3);
    expect(picks[0].avgProbability).toBeCloseTo(0.75);
  });
  it("does not double count an ensemble or duplicate algorithm versions", () => {
    const versions = [...models, { id: "old", algorithm: "catboost" }];
    expect(summarizeConsensus(versions, [row("0", 0.9), row("old", 0.9), row("1", 0.8), row("3", 0.99)])).toEqual([]);
  });
  it("rejects invalid probabilities and keeps tickers separate", () => {
    expect(summarizeConsensus(models, [row("0", NaN), row("1", 1.1), row("2", 0.9)])).toEqual([]);
    expect(summarizeConsensus(models, [row("0", 0.9), row("1", 0.8), row("2", 0.9, "AAPL")])).toEqual([]);
  });
});
it("shows only exact ten-session prices matching the saved return",()=>{
 const evidence={sessions_elapsed:10,price_at_check:100,current_price:110,outcome_10_session:10};
 expect(verifiedTradePrices(evidence,10)).toEqual({entryPrice:100,exitPrice:110});
 expect(verifiedTradePrices({...evidence,sessions_elapsed:9},10)).toBeNull();
 expect(verifiedTradePrices(evidence,-4)).toBeNull();
});
