import { describe, expect, it } from "vitest";
import { loadModelPredictions, summarizeModelPerformance } from "../../../supabase/functions/_shared/model-performance";

const versions = [
  { id: "v1", algorithm: "balanced_random_forest", version: "brf-1", status: "candidate", metrics: { test: { roc_auc: 0.478 } } },
  { id: "v2", algorithm: "lightgbm", version: "lgbm-1", status: "candidate", metrics: { test: { roc_auc: 0.61 } } },
];

describe("loadModelPredictions", () => {
  it("counts all 581 predictions for each of ten active models beyond both old row limits", async () => {
    const active = Array.from({ length: 10 }, (_, i) => ({ ...versions[0], id: `active-${i}` }));
    const stored = [
      ...Array.from({ length: 5000 }, () => ({ model_version_id: "retired", actual_label: null, predicted_label: "positive", actual_return: null })),
      ...active.flatMap(model => Array.from({ length: 581 }, () => ({ model_version_id: model.id, actual_label: null, predicted_label: "positive", actual_return: null }))),
    ];
    const ranges: number[][] = [];
    const predictions = await loadModelPredictions(active.map(m => m.id), async (ids, from, to) => {
      ranges.push([from, to]);
      return stored.filter(p => ids.includes(p.model_version_id)).slice(from, to + 1);
    });
    expect(ranges).toEqual([[0, 999], [1000, 1999], [2000, 2999], [3000, 3999], [4000, 4999], [5000, 5999], [5810, 6809]]);
    const result = summarizeModelPerformance(active, predictions);
    expect(result).toHaveLength(10);
    for (const model of result) {
      expect(model.predictions).toBe(581);
      expect(model.pending).toBe(581);
      expect(model.scored).toBe(0);
    }
  });

  it("skips fetching when there are no active models", async () => {
    expect(await loadModelPredictions([], async () => { throw new Error("Must not fetch"); })).toEqual([]);
  });

  it("rejects page errors rather than showing incomplete counts", async () => {
    await expect(loadModelPredictions(["v1"], async (_, from) => {
      if (from > 0) throw new Error("Page unavailable");
      return Array.from({ length: 1000 }, () => ({ model_version_id: "v1", actual_label: null, predicted_label: "positive", actual_return: null }));
    })).rejects.toThrow("Page unavailable");
  });
});

describe("summarizeModelPerformance", () => {
  it("does not call a negative prediction a winning buy or a losing excursion a profit", () => {
    const result=summarizeModelPerformance(versions,[
      {model_version_id:"v1",predicted_label:"negative",actual_label:"positive",actual_return:10},
      {model_version_id:"v1",predicted_label:"positive",actual_label:"positive",actual_return:-1},
    ]).find(m=>m.modelVersionId==="v1")!;
    expect(result.winRate).toBe(0); expect(result.avgReturnPct).toBe(-1);expect(result.positivePicksScored).toBe(1);
  });
  it("computes win rate, average return and ROC AUC per model", () => {
    const result = summarizeModelPerformance(versions, [
      { model_version_id: "v1", actual_label: "positive", predicted_label: "positive", actual_return: 4 },
      { model_version_id: "v1", actual_label: "negative", predicted_label: "positive", actual_return: -2 },
      { model_version_id: "v1", actual_label: "flat", predicted_label: "positive", actual_return: 0.5 },
      { model_version_id: "v1", actual_label: null, predicted_label: "positive", actual_return: null },
      { model_version_id: "v2", actual_label: "positive", predicted_label: "positive", actual_return: 6 },
    ]);
    const v1 = result.find(r => r.modelVersionId === "v1")!;
    expect(v1.predictions).toBe(4);
    expect(v1.scored).toBe(3);
    expect(v1.pending).toBe(1);
    expect(v1.winRate).toBeCloseTo(2 / 3, 4);
    expect(v1.avgReturnPct).toBeCloseTo(0.8333, 4);
    expect(v1.testRocAuc).toBe(0.478);
    const v2 = result.find(r => r.modelVersionId === "v2")!;
    expect(v2.winRate).toBe(1);
    expect(v2.avgReturnPct).toBe(6);
    expect(v2.testRocAuc).toBe(0.61);
  });

  it("returns null rates when a model has no scored predictions yet", () => {
    const result = summarizeModelPerformance(versions, [
      { model_version_id: "v1", actual_label: null, predicted_label: "positive", actual_return: null },
    ]);
    const v1 = result.find(r => r.modelVersionId === "v1")!;
    expect(v1.winRate).toBeNull();
    expect(v1.avgReturnPct).toBeNull();
    expect(v1.scored).toBe(0);
    expect(v1.pending).toBe(1);
  });

  it("handles models with no predictions and missing metrics", () => {
    const result = summarizeModelPerformance(
      [{ id: "v3", algorithm: "logistic_regression", version: "lr-1", status: "candidate", metrics: null }],
      [],
    );
    expect(result[0].predictions).toBe(0);
    expect(result[0].testRocAuc).toBeNull();
    expect(result[0].winRate).toBeNull();
    expect(result[0].rank).toBe(1);
    expect(result[0].isLeader).toBe(false);
  });

  it("orders leaderboard by scored win rate then average return and marks leader", () => {
    const result = summarizeModelPerformance(versions, [
      { model_version_id: "v1", actual_label: "positive", predicted_label: "positive", actual_return: 4 },
      { model_version_id: "v1", actual_label: "negative", predicted_label: "positive", actual_return: -2 },
      { model_version_id: "v2", actual_label: "positive", predicted_label: "positive", actual_return: 5 },
    ]);
    expect(result[0].modelVersionId).toBe("v2");
    expect(result[0].rank).toBe(1);
    expect(result[0].isLeader).toBe(true);
    expect(result[1].modelVersionId).toBe("v1");
    expect(result[1].rank).toBe(2);
    expect(result[1].isLeader).toBe(false);
  });
});
