type ClosingSeries = { timestamps: number[]; closes: number[] };

// Labels describe a benchmark proxy, not a prediction or an official regime.
// Use only prior completed sessions, so even an intraday decision is safe.
export function marketContextForDate(day: string, spy: ClosingSeries, vix: ClosingSeries) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isFinite(Date.parse(day))) return null;
  const series = (input: ClosingSeries) => input.timestamps.flatMap((timestamp, i) => {
    const price = input.closes[i];
    if (!Number.isFinite(timestamp) || !Number.isFinite(price) || price <= 0) return [];
    const date = new Date(timestamp * 1000).toISOString().slice(0, 10);
    return date < day ? [{ date, price }] : [];
  }).sort((a, b) => a.date.localeCompare(b.date));
  const stock = series(spy), volatility = series(vix);
  if (stock.length < 21 || !volatility.length) return null;
  const last = stock.at(-1)!;
  const vol = volatility.filter(bar => bar.date <= last.date).at(-1);
  const age = (date: string) => (Date.parse(day) - Date.parse(date)) / 86400000;
  if (!vol || age(last.date) > 4 || age(vol.date) > 4) return null;
  const change = (last.price / stock[stock.length - 21].price - 1) * 100;
  return {
    regime_date: day,
    broad_market_label: change > 3 ? "bull" : change < -3 ? "bear" : "sideways",
    volatility_label: vol.price > 30 ? "high_volatility" : vol.price < 15 ? "low_volatility" : "normal_volatility",
    trend_label: change > 1 ? "uptrend" : change < -1 ? "downtrend" : "rangebound",
    spy_return_20d: change, vix_level: vol.price,
    source: "yahoo_spy_vix_point_in_time", confidence_score: 0.7,
    metadata: { as_of_date: last.date, vix_as_of_date: vol.date, completed_sessions_only: true,
      proxy: "SPY_20_trading_session_return_and_VIX",
      thresholds: { bull_above_pct: 3, bear_below_pct: -3, high_vix_above: 30, low_vix_below: 15 } },
  };
}