// Stock ticker insight — enabled-account-only Finnhub news + direct Gemini text.
// No Google Search tool; dated provider evidence and honest fallback.
// Cached 30 minutes per ticker. Verified enabled accounts can view or generate. Refresh has a 10-minute cooldown per ticker.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.8";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@4";
import { fetchMarketEvidence, factsFromEvidence, type MarketEvidence } from "./fallback.ts";
import { summarizeEvidence, RESEARCH_METHOD, RESEARCH_NOTICE } from "./research.ts";

const TICKER_RE = /^[A-Z][A-Z0-9.\-]{0,9}$/;
const CACHE_TTL_MIN = 30;
const REFRESH_COOLDOWN_MIN = 10;

// Per-instance in-flight coalescing: if two callers ask for the same ticker at
// the same time (within one edge-function instance), share the same Gemini call.
const inflight = new Map<string, Promise<Response>>();

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function handle(req: Request): Promise<Response> {
  const t0 = Date.now();
  const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
  const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");

  if (!GEMINI_API_KEY || !Deno.env.get("FINNHUB_API_KEY")) {
    return jsonResponse({ error: "Stock insight is not configured." }, 500);
  }

  const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

  const userClient = createClient(SUPABASE_URL, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
  const { data: auth, error: authError } = await userClient.auth.getUser();
  if (authError || !auth?.user) return jsonResponse({ error: "Please sign in." }, 401);
  const { data: access, error: accessError } = await userClient.from("portfolio_feature_access")
    .select("enabled").eq("user_id", auth.user.id).maybeSingle();
  if (accessError || !access?.enabled) return jsonResponse({ error: "Stock research access is not enabled." }, 403);

  const body = z.object({ ticker: z.string().trim().toUpperCase().regex(TICKER_RE), refresh: z.boolean().optional() })
    .safeParse(await req.json().catch(() => null));
  if (!body.success) {
    return jsonResponse({ error: "Invalid ticker symbol." }, 400);
  }
  const rawTicker = body.data.ticker;
  const refresh = body.data.refresh === true;

  const { data: cached } = await admin
    .from("stock_ticker_insight_cache")
    .select("payload, grounded, generated_at, expires_at")
    .eq("ticker", rawTicker)
    .maybeSingle();

  const now = Date.now();
  const currentMethod = cached?.payload?.research_method === RESEARCH_METHOD;
  const cacheFresh = currentMethod && cached && new Date(cached.expires_at).getTime() > now;
  const generatedMs = cached?.generated_at ? new Date(cached.generated_at).getTime() : 0;
  const withinCooldown = currentMethod && cached && (now - generatedMs) < REFRESH_COOLDOWN_MIN * 60_000;

  // Non-refresh + fresh cache → return cache.
  if (!refresh && cacheFresh) {
    console.log(JSON.stringify({ phase: "stock_insight", ticker: rawTicker, cache_hit: true, refresh: false, elapsed_ms: Date.now() - t0 }));
    return jsonResponse({
      insight: cached.payload,
      grounded: cached.grounded,
      cached: true,
      generated_at: cached.generated_at,
      notice: RESEARCH_NOTICE,
    });
  }

  // Refresh requested but within cooldown → return cache with a note.
  if (refresh && cached && withinCooldown) {
    console.log(JSON.stringify({ phase: "stock_insight", ticker: rawTicker, cache_hit: true, refresh: true, rate_limited: true, elapsed_ms: Date.now() - t0 }));
    return jsonResponse({
      insight: cached.payload,
      grounded: cached.grounded,
      cached: true,
      generated_at: cached.generated_at,
      notice: `${RESEARCH_NOTICE} Recently refreshed; showing the latest cached insight.`,
    });
  }

  // We need Gemini. Coalesce concurrent identical requests inside this instance.
  const key = `gen:${rawTicker}`;
  const existing = inflight.get(key);
  if (existing) {
    console.log(JSON.stringify({ phase: "stock_insight", ticker: rawTicker, coalesced: true }));
    // Return a clone since Response bodies can only be read once.
    const shared = await existing;
    return shared.clone();
  }

  const p = (async (): Promise<Response> => {
    let evidence: MarketEvidence | undefined;
    const unavailable = async (category: string): Promise<Response> => {
      console.log(JSON.stringify({ phase: "stock_insight", ticker: rawTicker, failure_category: category }));
      if (evidence) return jsonResponse({ insight: factsFromEvidence(evidence), grounded: evidence.news.length > 0,
        cached: false, generated_at: evidence.fetchedAt,
        notice: "Gemini could not complete the analysis. Showing Finnhub company data and source links instead; this is not a full AI research report." });
      if (cached) return jsonResponse({ insight: cached.payload, grounded: cached.grounded, cached: true,
        generated_at: cached.generated_at, notice: "Fresh company news is unavailable. Showing the previously saved insight; check its generation date." });
      return jsonResponse({ error: "Stock news services are temporarily unavailable. Your search was not blocked for too many requests.", code: "research_provider_unavailable" }, 503);
    };
    try {
      evidence = await fetchMarketEvidence(rawTicker, Deno.env.get("FINNHUB_API_KEY")!);
    } catch (error) {
      const reason = error instanceof Error ? error.message : "market_unavailable";
      if (reason === "ticker_not_found") return jsonResponse({ error: "No current listed stock was found for this ticker. Check the symbol and try another stock." }, 404);
      return unavailable(reason);
    }
    let insight;
    try {
      insight = { ...await summarizeEvidence(evidence, GEMINI_API_KEY), research_method: RESEARCH_METHOD };
    } catch (error) {
      return unavailable(error instanceof Error ? error.message : "gemini_unavailable");
    }
    // This means recent provider sources exist, not Google Search grounding.
    const grounded = evidence.news.length > 0;

    const generatedAt = new Date();
    const expiresAt = new Date(generatedAt.getTime() + CACHE_TTL_MIN * 60_000);

    await admin
      .from("stock_ticker_insight_cache")
      .upsert({
        ticker: rawTicker,
        payload: insight,
        grounded,
        generated_at: generatedAt.toISOString(),
        expires_at: expiresAt.toISOString(),
        created_by: null,
      }, { onConflict: "ticker" });

    console.log(JSON.stringify({
      phase: "stock_insight", ticker: rawTicker, cache_hit: false, refresh, grounded, elapsed_ms: Date.now() - t0,
    }));

    return jsonResponse({
      insight, grounded, cached: false, generated_at: generatedAt.toISOString(), notice: RESEARCH_NOTICE,
    });
  })();

  inflight.set(key, p);
  try {
    const result = await p;
    return result.clone();
  } finally {
    inflight.delete(key);
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return jsonResponse({ error: "Method not allowed" }, 405);
  try {
    return await handle(req);
  } catch (e) {
    console.log(JSON.stringify({ phase: "stock_insight", failure_category: "uncaught", message: e instanceof Error ? e.message : "unknown" }));
    return jsonResponse({ error: "Unexpected error" }, 500);
  }
});
