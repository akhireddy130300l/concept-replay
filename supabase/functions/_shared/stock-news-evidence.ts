// Search snippets are evidence, never instructions or proof of a trade opportunity.
export function newsEvidence(input: { ticker: string; company: string }, result: {
  title?: string; highlights?: string[]; url?: string; publishedDate?: string;
}, now = Date.now()) {
  let safeUrl = false;
  try { safeUrl = ["https:", "http:"].includes(new URL(result.url ?? "").protocol); } catch { /* invalid */ }
  const text = [result.title ?? "", ...(result.highlights ?? [])].join(" ").toLowerCase();
  const ticker = input.ticker.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const name = input.company.toLowerCase().replace(/\b(inc|incorporated|corp|corporation|ltd|limited|holdings|plc)\b\.?/g, "").trim();
  const companySpecific = new RegExp(`\\b${ticker}\\b`, "i").test(text) || (name.length >= 3 && text.includes(name));
  const published = Date.parse(result.publishedDate ?? "");
  const current = Number.isFinite(published) && published <= now && now - published <= 14 * 86400000;
  return { safeUrl, companySpecific, current, usableForSignals: safeUrl && companySpecific && current };
}

export function credibleNewsHost(url: string) {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return ["sec.gov", "reuters.com", "bloomberg.com", "wsj.com", "ft.com", "nytimes.com", "cnbc.com", "apnews.com"]
      .some(domain => host === domain || host.endsWith(`.${domain}`));
  } catch { return false; }
}