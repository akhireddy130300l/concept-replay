// Provider facts only: no AI-generated prices, analyst views, or trade advice.
export async function marketFallback(ticker: string, apiKey: string, now = Date.now()) {
  async function read(path: string, params: Record<string, string>) {
    const url = new URL(`https://finnhub.io/api/v1/${path}`);
    for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
    const response = await fetch(url, {
      headers: { "X-Finnhub-Token": apiKey }, signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error(`market_http_${response.status}`);
    return response.json();
  }
  const profile = await read("stock/profile2", { symbol: ticker });
  if (!profile?.ticker || !profile?.name) throw new Error("ticker_not_found");
  if (String(profile.ticker).toUpperCase() !== ticker) throw new Error("ticker_not_found");
  const [quoteResult, newsResult] = await Promise.allSettled([
    read("quote", { symbol: ticker }),
    read("company-news", { symbol: ticker, from: new Date(now - 14 * 86400000).toISOString().slice(0, 10), to: new Date(now).toISOString().slice(0, 10) }),
  ]);
  const quote = quoteResult.status === "fulfilled" ? quoteResult.value : null;
  const hasQuote = typeof quote?.c === "number" && quote.c > 0 && typeof quote?.t === "number" && quote.t > 0 && quote.t * 1000 <= now;
  const articles = newsResult.status === "fulfilled" && Array.isArray(newsResult.value) ? newsResult.value : [];
  const news = articles.filter((article) => {
    try {
      return ["https:", "http:"].includes(new URL(article.url).protocol) && typeof article.headline === "string" &&
        typeof article.datetime === "number" && article.datetime * 1000 <= now && article.datetime * 1000 >= now - 14 * 86400000;
    } catch { return false; }
  }).slice(0, 5);
  return {
    ticker, company_name: String(profile.name), generated_at: new Date(now).toISOString(),
    summary: "AI news analysis is temporarily unavailable. This is a provider-supplied company overview and news list, not an AI recommendation.",
    market_status: { recent_movement: hasQuote ? `Last reported price: ${quote.c} ${profile.currency || "USD"}. Quote timestamp: ${new Date(quote.t * 1000).toISOString()}. This is not a live execution price.` : "A verified quote is currently unavailable." },
    key_catalysts: news.map((article) => ({ title: article.headline, details: `Published ${new Date(article.datetime * 1000).toISOString().slice(0, 10)}. Read the original article for details.`, source_name: String(article.source || "News source"), source_url: article.url })),
    financial_health: { summary: "Financial analysis is unavailable in this fallback." },
    risk_flags: ["AI analysis unavailable; these headlines have not been assessed as trading catalysts.", ...(news.length ? [] : ["No verified recent news was available from the market-data provider."])],
    sources: [{ name: "Finnhub company data", url: "https://finnhub.io" }, ...news.map((article) => ({ name: String(article.source || article.headline), url: article.url }))],
    disclaimer: "This is informational only and not investment advice.",
  };
}