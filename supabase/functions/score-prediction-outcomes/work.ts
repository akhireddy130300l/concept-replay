export type PendingPrediction = { id: string; ticker: string; prediction_date: string; training_example_id: string | null };

// Bound market requests and writes independently of the number of model versions.
export function scoringGroups<T extends PendingPrediction>(rows: T[], maxTickers = 40, maxGroups = 100): T[] {
  const groups = new Map<string, T>();
  const tickers = new Set<string>();
  for (const row of rows) {
    const ticker = row.ticker.toUpperCase();
    if (!tickers.has(ticker) && tickers.size >= maxTickers) continue;
    const key = `${ticker}::${row.prediction_date}`;
    if (groups.has(key)) continue;
    if (groups.size >= maxGroups) break;
    tickers.add(ticker);
    groups.set(key, row);
  }
  return [...groups.values()];
}
