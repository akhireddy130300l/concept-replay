export interface ConsensusPrediction {
  id: string;
  ticker: string;
  model_version_id: string | null;
  predicted_probability: number | null;
}

export interface ConsensusModel { id: string; algorithm: string | null }

export function verifiedTradePrices(outcome: { sessions_elapsed: number | null; price_at_check: number | null;
  current_price: number | null; outcome_10_session: number | null } | undefined, actualReturn: number | null) {
  if (!outcome || outcome.sessions_elapsed !== 10 || actualReturn === null) return null;
  const entry = outcome.price_at_check, exit = outcome.current_price;
  if (entry === null || exit === null || !Number.isFinite(entry) || !Number.isFinite(exit) || entry <= 0 || exit <= 0) return null;
  if (Math.abs((exit / entry - 1) * 100 - actualReturn) > 0.05) return null;
  return { entryPrice: entry, exitPrice: exit };
}

// An ensemble is not an independent vote. One algorithm gets at most one vote per ticker.
export function summarizeConsensus(models: ConsensusModel[], predictions: ConsensusPrediction[]) {
  const algorithms = new Map(models.filter(m => m.algorithm && m.algorithm !== "consensus_ensemble").map(m => [m.id, m.algorithm as string]));
  const totalModels = new Set(algorithms.values()).size;
  const tickers = new Map<string, Map<string, number>>();
  for (const row of predictions) {
    const algorithm = row.model_version_id ? algorithms.get(row.model_version_id) : undefined;
    const probability = row.predicted_probability;
    if (!algorithm || probability === null || !Number.isFinite(probability) || probability <= 0.65 || probability > 1) continue;
    const votes = tickers.get(row.ticker) ?? new Map<string, number>();
    // Rows arrive in stable ID order; duplicate versions never add extra votes.
    if (!votes.has(algorithm)) votes.set(algorithm, probability);
    tickers.set(row.ticker, votes);
  }
  return [...tickers].filter(([, votes]) => votes.size >= 3).map(([ticker, votes]) => ({
    ticker, agreeingModels: votes.size, totalModels,
    avgProbability: [...votes.values()].reduce((sum, value) => sum + value, 0) / votes.size,
    algorithms: [...votes.keys()].sort(),
  })).sort((a, b) => b.agreeingModels - a.agreeingModels || b.avgProbability - a.avgProbability || a.ticker.localeCompare(b.ticker)).slice(0, 5);
}