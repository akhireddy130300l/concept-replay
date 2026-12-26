import { createClient, type SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";
import { authenticateCronRequest } from "../_shared/cron-auth.ts";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { fetchYahooChartWithRetry, type YahooChart } from "../_shared/yahoo-chart.ts";
import {
  computeHorizonOutcome,
  DEFAULT_HORIZON_SESSIONS,
} from "../_shared/prediction-outcomes.ts";
import {
  DEFAULT_PROMOTION_THRESHOLDS,
  DEFAULT_CHALLENGER_WIN_RATE_MARGIN,
  evaluatePromotionGate,
  selectPromotionWinner,
  type LiveModelBenchmark,
  type PromotionCandidateInput,
} from "../_shared/model-promotion-gate.ts";

import { scoringGroups } from "./work.ts";

const LOCK_NAME = "score-prediction-outcomes";
const LOCK_SECONDS = 300;
const CHART_CONCURRENCY = 6;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function runAutoPromotionCheck(admin: SupabaseClient, nowIso: string) {
  const [{ data: candidates }, { data: liveModels }] = await Promise.all([
    admin
      .from("model_versions")
      .select("id, version, algorithm, status, metrics")
      .eq("status", "candidate")
      .order("created_at", { ascending: false })
      .limit(10),
    admin
      .from("model_versions")
      .select("id, version, algorithm, status, metrics")
      .eq("status", "live")
      .order("promoted_at", { ascending: false })
      .limit(1),
  ]);

  if (!candidates || candidates.length === 0) {
    return { checked: 0, promoted: false, reason: "no_candidate_models" };
  }

  const scoreModel = async (modelId: string) => {
    const rows: { actual_label: string; actual_return: number }[] = [];
    let offset = 0;
    while (true) {
      const { data, error } = await admin.from("prediction_history")
        .select("actual_label, actual_return").eq("model_version_id", modelId)
        .eq("predicted_label", "positive")
        .not("actual_label", "is", null).not("actual_return", "is", null)
        .order("id", { ascending: true }).range(offset, offset + 999);
      if (error) throw error;
      if (!data?.length) break;
      rows.push(...data);
      offset += data.length;
    }
    const scoredCount = rows.length;
    const positiveCount = rows.filter((r) => Number(r.actual_return) > 0).length;
    const avgReturnPct =
      scoredCount > 0
        ? rows.reduce((sum, r) => sum + Number(r.actual_return ?? 0), 0) / scoredCount
        : 0;
    return { scoredCount, positiveCount, avgReturnPct };
  };

  let currentLive: LiveModelBenchmark | null = null;
  const liveModel = liveModels?.[0];
  if (liveModel) {
    const liveStats = await scoreModel(liveModel.id);
    if (liveStats.scoredCount > 0) {
      currentLive = {
        modelVersionId: liveModel.id,
        winRate: liveStats.positiveCount / liveStats.scoredCount,
        avgReturnPct: liveStats.avgReturnPct,
      };
    }
  }

  const evaluated: PromotionCandidateInput[] = [];
  for (const model of candidates) {
    const stats = await scoreModel(model.id);
    const metrics = model.metrics as Record<string, Record<string, unknown>> | null;
    // Legacy candidates lack comparable walk-forward/calibration evidence.
    const foundations = metrics?.foundation_readiness;
    if (foundations?.eligible !== true) continue;
    const rawAuc = metrics?.test?.roc_auc;
    const testRocAuc = typeof rawAuc === "number" && Number.isFinite(rawAuc) ? rawAuc : null;
    const evaluation = evaluatePromotionGate({
      scoredCount: stats.scoredCount,
      positiveCount: stats.positiveCount,
      avgReturnPct: stats.avgReturnPct,
      testRocAuc,
      thresholds: DEFAULT_PROMOTION_THRESHOLDS,
    });
    evaluated.push({
      modelVersionId: model.id,
      version: model.version,
      algorithm: model.algorithm,
      status: model.status,
      evaluation,
    });
  }

  const selection = selectPromotionWinner(evaluated, currentLive, DEFAULT_CHALLENGER_WIN_RATE_MARGIN);
  if (selection.winner) {
    const winner = selection.winner;
    await admin
      .from("model_versions")
      .update({ status: "retired" })
      .eq("status", "live");

    await admin
      .from("model_versions")
      .update({ status: "live", promoted_at: nowIso })
      .eq("id", winner.modelVersionId);

    const summary = `auto_promoted: scored=${winner.evaluation.scoredCount} win_rate=${(winner.evaluation.winRate * 100).toFixed(1)}% avg_return=${winner.evaluation.avgReturnPct.toFixed(2)}% roc_auc=${winner.evaluation.testRocAuc?.toFixed(3)}`;
    await admin.from("ml_model_promotions").insert({
      model_version_id: winner.modelVersionId,
      from_status: winner.status,
      to_status: "live",
      reason: summary,
    });

    console.log(`[score-prediction-outcomes] ${summary} version=${winner.version}`);
    return {
      checked: candidates.length,
      promoted: true,
      model_version: winner.version,
      evaluation: winner.evaluation,
    };
  }

  return { checked: candidates.length, promoted: false, reason: selection.reason };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceKey) {
    return json({ error: "missing_server_config" }, 500);
  }

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // Cron-secret authentication (supports both vault get_cron_secret and managed LOVABLE_CRON_SECRET)
  const { data: vaultSecret } = await admin.rpc("get_cron_secret");
  const managedSecret = Deno.env.get("LOVABLE_CRON_SECRET") ?? "";
  const validSecrets = [vaultSecret, managedSecret].filter(
    (s): s is string => typeof s === "string" && s.length > 0,
  );
  const headerSecret =
    req.headers.get("x-cron-secret") ??
    req.headers.get("x-lovable-cron-secret") ??
    req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ??
    "";
  if (validSecrets.length === 0 || !validSecrets.includes(headerSecret)) {
    const authFailure = authenticateCronRequest(req);
    if (authFailure) return authFailure;
  }

  let limit = 1000;
  let horizon = DEFAULT_HORIZON_SESSIONS;
  try {
    if (req.method === "POST") {
      const body = await req.json().catch(() => ({}));
      if (typeof body?.limit === "number" && body.limit >= 1 && body.limit <= 1000) {
        limit = Math.floor(body.limit);
      }
      if (typeof body?.horizon === "number" && body.horizon >= 1 && body.horizon <= 60) {
        horizon = Math.floor(body.horizon);
      }
    }
  } catch {
    // use defaults
  }

  const { data: lockAcquired, error: lockErr } = await admin.rpc("try_acquire_run_lock", {
    _name: LOCK_NAME,
    _seconds: LOCK_SECONDS,
  });
  if (lockErr || !lockAcquired) {
    return json({ ok: true, skipped: "lock_held" }, 200);
  }

  try {
    const { data: rows, error: qErr } = await admin
      .from("prediction_history")
      .select("id, ticker, prediction_date, training_example_id")
      .is("actual_label", null)
      .not("ticker", "is", null)
      .not("prediction_date", "is", null)
      .lte("prediction_date", new Date(Date.now() - horizon * 86400000).toISOString().slice(0, 10))
      .order("prediction_date", { ascending: false })
      .order("id", { ascending: true })
      .limit(limit);

    if (qErr) throw qErr;
    // One result applies to every model predicting the same stock/date.
    // Deduplicate work, not stored predictions; preserve all model history.
    // Include already-graded rows whose saved prices belong to a different horizon.
    // This repairs the research display without manufacturing entry/exit prices.
    const repairOutcomes = await admin.from("swing_training_outcomes")
      .select("training_example_id")
      .not("outcome_10_session", "is", null)
      .or("sessions_elapsed.neq.10,current_price.is.null,price_at_check.is.null")
      .order("checked_at", { ascending: false }).order("id").limit(400);
    if (repairOutcomes.error) throw repairOutcomes.error;
    const repairIds = (repairOutcomes.data ?? []).map(r => r.training_example_id);
    const repairRows = repairIds.length ? await admin.from("prediction_history")
      .select("id,ticker,prediction_date,training_example_id")
      .in("training_example_id", repairIds).not("actual_label", "is", null)
      .order("prediction_date", { ascending: false }).order("id").limit(1000) : { data: [], error: null };
    if (repairRows.error) throw repairRows.error;
    const sourceRows = [...(rows ?? []), ...(repairRows.data ?? [])];
    const pendingRows = scoringGroups(sourceRows);
    if (pendingRows.length === 0) {
      const promotion = await runAutoPromotionCheck(admin, new Date().toISOString());
      return json({
        ok: true,
        scanned: 0,
        matured: 0,
        updated: 0,
        pending: 0,
        failed: 0,
        tickers_fetched: 0,
        promotion,
      });
    }

    const uniqueTickers = Array.from(
      new Set(pendingRows.map((r) => String(r.ticker).toUpperCase())),
    );
    const charts = new Map<string, YahooChart>();

    for (let i = 0; i < uniqueTickers.length; i += CHART_CONCURRENCY) {
      const batch = uniqueTickers.slice(i, i + CHART_CONCURRENCY);
      const results = await Promise.all(
        batch.map(async (ticker) => ({
          ticker,
          res: await fetchYahooChartWithRetry(ticker, 1, "1y"),
        })),
      );
      for (const { ticker, res } of results) {
        if (res.ok === true) charts.set(ticker, res.chart);
      }
    }

    let matured = 0;
    let updated = 0;
    let pending = 0;
    let failed = 0;
    const nowIso = new Date().toISOString();

    for (const row of pendingRows) {
      const ticker = String(row.ticker).toUpperCase();
      const chart = charts.get(ticker);
      if (!chart) {
        failed++;
        continue;
      }

      const outcome = computeHorizonOutcome({
        predictionDate: String(row.prediction_date),
        horizonSessions: horizon,
        timestamps: chart.timestamps,
        closes: chart.closes,
        highs: chart.highs,
        lows: chart.lows,
      });

      if (!outcome.matured) {
        if (outcome.reason === "pending_horizon") pending++;
        else failed++;
        continue;
      }

      matured++;
      const { count, error: updErr } = await admin
        .from("prediction_history")
        .update({
          actual_return: outcome.actualReturnPct,
          actual_label: outcome.actualLabel,
          actual_label_at: nowIso,
        }, { count: "exact" })
        .eq("ticker", row.ticker)
        .eq("prediction_date", row.prediction_date);

      if (updErr) {
        failed++;
        continue;
      }
      updated += count ?? 0;

      const exampleIds = [...new Set(sourceRows.filter(r => r.ticker === row.ticker && r.prediction_date === row.prediction_date)
        .map(r => r.training_example_id).filter((id): id is string => Boolean(id)))];
      if (exampleIds.length && horizon === DEFAULT_HORIZON_SESSIONS) {
        const { error: outcomeError } = await admin
          .from("swing_training_outcomes")
          .update({
            outcome_checked_at: nowIso,
            sessions_elapsed: outcome.sessionsElapsed,
            price_at_check: outcome.entryPrice,
            current_price: outcome.exitPrice,
            return_pct_current: outcome.actualReturnPct,
            max_gain_pct: outcome.maxGainPct,
            max_drawdown_pct: outcome.maxDrawdownPct,
            outcome_10_session: outcome.actualReturnPct,
            label_10_session: outcome.actualLabel,
            final_label: outcome.actualLabel,
          })
          .in("training_example_id", exampleIds);
        if (outcomeError) throw outcomeError;
      }
    }

    console.log(
      `[score-prediction-outcomes] scanned=${pendingRows.length} matured=${matured} updated=${updated} pending=${pending} failed=${failed} tickers=${charts.size}/${uniqueTickers.length}`,
    );
    const promotion = await runAutoPromotionCheck(admin, nowIso);
    return json({
      ok: true,
      scanned: pendingRows.length,
      matured,
      updated,
      pending,
      failed,
      tickers_fetched: charts.size,
      promotion,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "unknown_error";
    console.error(`[score-prediction-outcomes] error=${msg}`);
    return json({ error: msg }, 500);
  } finally {
    await admin.rpc("release_run_lock", { _name: LOCK_NAME });
  }
});