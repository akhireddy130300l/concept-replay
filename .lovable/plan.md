# Bucks: isolated research-only forward testing

## Purpose and boundaries

Build a separate research workspace that records external historical models' predictions before entry, measures subsequent ten-session outcomes, and compares virtual portfolios. It must never place real orders, import executable historical models, promote models, or alter existing models/candidates/safety checks.

The user reports that external training and simulations are complete. The attached ZIP remains an audit package, not training results or models; no performance/readiness claims can be independently confirmed from it. Obtain version manifests and result summaries later, without importing historical prediction rows into the forward record.

No implementation is authorized by this plan. The daily external delivery method is awaiting the user's answer.

## Existing architecture reviewed

- The current app has React Router pages for stock research, portfolio research, and ML training. Add a separate Bucks page within the existing routing/layout system.
- `portfolio_positions` stores owner-scoped shares, cost, purchase date, and soft deletion. Read it only to propose an initial ARM snapshot; simulated holdings must live elsewhere and never write back.
- `trained_models`, `model_versions`, and `prediction_history` form the existing model track. The registry retires older candidates by algorithm, without dataset/target scoping. Its previous-model lookup is also broad. Do not reuse this registry for Bucks.
- `score-prediction-outcomes` computes legacy close-based outcomes and contains automatic promotion. Bucks must have a distinct scorer with no path to that function's promotion logic.
- Existing historical backtest tables are empty in the inspected database. They are not owner-account ledgers; `backtest_runs` defaults to 100,000 starting cash. Do not repurpose them for ARM-funded forward accounts.
- Current prediction and backtest read policies are feature-entitlement based, whereas saved holdings are owner-scoped. Bucks needs owner isolation plus entitlement, not inherited cross-owner reads.
- Existing Yahoo chart parsing retains closes/highs/lows/volumes but not opening prices or adjustment factors. It is not sufficient unchanged for next-open labels. Its missing-bar filtering must not compress the trading calendar.
- Existing training runs use a GitHub workflow. Leave that workflow, current stock emails, and research portal unchanged; a separate external prediction producer is needed.

## Product behavior

A permanent banner states: **Research only — virtual Bucks, no brokerage orders.** Screens show account equity, cash, ARM/other positions, model comparison, daily prediction coverage, pending/matured outcomes, simulated fills, costs, drawdowns, and readiness reasons.

Historical reported metrics and prospective measurements must be visually distinct. “Best observed research result” is not “approved”, “production”, or guaranteed profit. A failed/missing model stays visible instead of silently disappearing.

## Required changes in implementation order

### 1. Freeze contracts and external model identities

Create a metadata-only registry for each externally trained model family and immutable version. Store dataset/feature/target versions, exact feature order, output type, external artifact digest/reference, training cutoff, calibration definition, reported historical metrics, and unresolved audit warnings. No binaries, pickle/joblib uploads, inference code, or historical predictions enter the app.

A new version starts a new forward cohort. Never overwrite predictions or select model versions using their later outcomes. Enroll every supplied family explicitly; distinguish ensembles from independent algorithms.

Keep the historical contract:

```text
signal from completed session D
entry at next session's opening price
entry day is held session 1
exit at held session 10 close
return = adjusted exit / consistently adjusted entry - 1
unit = fraction; 0.05 displays as 5%
```

Legacy prediction-close targets and percentage-point fields remain separate. Classification probabilities, ranking scores, and expected returns are different outputs; store their meaning rather than calling all of them probabilities.

### 2. Receive daily predictions before entry

Models remain in the external environment. It sends only metadata and fresh predictions for a frozen universe/features snapshot. The unanswered delivery choice changes the producer, not the Cloud record/scoring design:

- User-run Colab: run and submit before the deadline; missed days remain missed.
- Unattended external runner: separate inference-only process and credentials, with availability/cost/setup reviewed before implementation.
- Existing daily process: adapt its actual format after reviewing it.

Require an immutable model/version identifier, signal date, universe digest, feature snapshot/digest and availability cutoff, output units/type, and rows for all eligible securities or explicit model failures. Record complete coverage, not only successful top picks.

The server derives owner identity from the authenticated principal and stamps received time. Use a versioned deadline before the next regular-market opening; a proposed buffer is 15 minutes. Future dates, stale versions, unknown securities, non-finite scores, and incompatible targets/units fail validation. Client timestamps are informational, never proof of timeliness.

Freeze each accepted model/date batch atomically, including chunk finalization if needed. Identical retries return the same receipt; conflicting retries cannot replace it. Late submissions remain visible but are excluded from prospective eligible performance/fills. Never reconstruct missed forecasts retrospectively. Server receipt proves timely commitment, not that an external model truly used the declared features; label that provenance limitation.

For machine submissions, use a dedicated scoped credential/signature, replay protection, and server-side account binding; never share current ML registry credentials. No private portfolio data goes to the external runner unless explicitly approved.

### 3. Collect verified market evidence and mature outcomes

Use a regular-session exchange calendar with holidays, early closes, and daylight-saving time. Resolve entry/exit by calendar session IDs, not elapsed days or available-bar index. Save expected entry and tenth-held-session exit on acceptance.

Add a separate market-evidence adapter that retains raw opens/closes, adjusted closes/factors, volume, currency, provider, session date, retrieval time, and corporate-action evidence. Validate consistency with the external training feature/return definitions. Choose/confirm the provider before launch; do not silently substitute raw Yahoo closes for adjusted training labels.

Fetch each symbol/session once across all model families and benchmarks. Zero-volume bars, gaps, reused identities, and unverified terminal events become unavailable/unresolved, not invented fills or losses. Provider corrections append a new evidence revision; preserve original receipts and scoring history.

Score only after the actual tenth held session closes and evidence is available. Keep pending, late, missing entry, interior gap, unresolved exit, and scored states separate. Record gross fraction returns, cost-adjusted results, entry/exit evidence, scoring time, and method version. Observational prediction outcomes are independent of whether an account could afford the trade.

Use bounded idempotent workers, account/day locks, pagination, and checkpointed retries. Consolidate time-based work into one new daily orchestration schedule after the regular close plus a bounded retry while unresolved work exists. Intraday provider polling is out of scope. Exact callback timing must accommodate early closes and data-finalization delays.

### 4. Create funded virtual accounts and fair benchmarks

Initialize from the user-confirmed current ARM quantity, **zero cash**. Freeze a fresh verified market valuation at inception; do not reuse an old screenshot's total. Retain cost basis as context, distinct from forward starting equity.

Create an isolated model comparison account per version and benchmark, each with the same starting ARM shares and zero cash. Each is a counterfactual copy, not extra money in one combined account. No borrowing, negative cash, leverage, short selling, deposits, or reuse of proceeds.

Freeze the same allocation/rebalance/cost rules for all model accounts before testing. Existing ARM is a seasoned initial holding, not a purchase on inception day; an ARM sale may fund later purchases. Execute a precommitted sale first, deduct costs, then size purchases from actual available proceeds under an explicit settlement assumption. Never assume a future sale will cover a purchase.

No lot purchased on session T may be sold on T, including emergency exits. Carry blocked exits to the next eligible session and disclose gap risk. Simulated orders are internal intents only; no broker connection or order API exists. Use deterministic decimal accounting and per-lot entry sessions.

Benchmarks:

- **Hold ARM:** retain original shares, with comparable corporate-action accounting.
- **SPY:** precommit conversion of initial ARM at the first eligible session, then buy SPY using net proceeds; retain conversion costs/cash residue.
- **Momentum:** fixed past-only price momentum ranking on the same universe, with identical funding, trade eligibility, turnover, and costs.

Separate the strict ten-session forecast experiment from portfolio policy. Recommended first policy: fixed scheduled next-open entries and tenth-held-session close exits, with explicit cash/size rules; do not infer stop/target performance from terminal returns. If later risk exits are enabled, version them separately and keep ten-session forecast grades unchanged. Missing fills block the dependent simulation, not the entire model's prediction record.

### 5. Measure performance and readiness honestly

Show every model/version's on-time coverage, missing batches, forecasts, matured/unresolved counts, gross/net returns, top-k ranking quality, and probability calibration only where the target is a defined binary outcome. Show account equity, realized/unrealized P/L, cash, exposure, turnover, total modeled costs, and peak-to-trough drawdown.

Compare ARM/SPY/momentum over identical dates with cost sensitivity. Show both prediction statistics and funded-account performance; average overlapping forecast returns are not compounded portfolio returns. Use time-block uncertainty and minimum distinct matured dates, not just a large correlated row count.

Create a separate versioned research assessment: external evidence received/verified, contract alignment, timely coverage, data/identity quality, sufficient prospective history, calibration where applicable, benchmark-relative net performance, drawdown, and cost robustness. Unsupported checks display pending/unknown, never passed. Freeze thresholds before prospective outcomes; historical evidence does not substitute for forward observations.

Existing readiness checks remain untouched. Survivorship/identity limitations remain visible. Research assessment never promotes a model or enables real trading, even when every check passes. No promotion button or hidden automatic transition exists.

### 6. Validate isolation and safety before starting

Tests must exercise immutable early receipts, rejected late/conflicting submissions, all-family coverage, calendar holidays/early closes, exact ten-held-session indexing, decimal/percentage conversion, adjustment consistency, missing/zero-volume data, duplicate scoring, owner separation, zero initial cash, funded trade ordering, no same-day lot exit, cost conservation, benchmark fairness, drawdown, and unknown readiness.

Verify existing registry/candidate statuses, prediction counts, promotion behavior, and schedules are unchanged by Bucks registration/submission/scoring. Confirm signed-out and cross-owner access fail, no executable artifacts are accepted, and no brokerage/promotion paths exist. Check the Bucks screen as both entitled and unauthorized users.

## Technical details: new isolated storage

All new tables belong in `public` with a `bucks_` prefix. Do not rename or extend existing model/portfolio tables for this work.

- `bucks_model_versions`: owner-scoped immutable metadata and external version contracts.
- `bucks_experiments`: cohort, universe/target/cost/policy definitions and inception snapshot.
- `bucks_daily_runs`: model/date batches, hashes, receipt/deadline, completeness/failure status.
- `bucks_predictions`: per-version/security/session committed outputs and features provenance.
- `bucks_market_evidence`: reusable dated price/action evidence with revisions; no owner-private content.
- `bucks_outcomes`: append-only scored evidence/results per prediction and method revision.
- `bucks_accounts`: model/benchmark identity, initial ARM snapshot and policy.
- `bucks_ledger`: internal intents, fills, per-lot/cash effects, costs, and rejection reasons.
- `bucks_equity_snapshots`: account/session equity, cash, exposure, drawdown, evidence status.

Enforce owner-and-entitlement reads, validated server-only ledger/prediction writes, foreign-key/owner/session indexes, and immutable receipts. Use migrations only during approved implementation. Keep secrets in secure settings, never browser code. Store market sessions consistently and display timestamps in the user's local timezone. Archive experiments/models with soft deletion; never delete research evidence to improve reported results.

## Inputs before implementation

Confirm daily external delivery, obtain all-family metadata/result manifests and output schemas, verify feature/universe/adjustment contracts and provider availability, confirm ARM quantity/inception, and freeze portfolio/cost/benchmark/readiness policies. Nothing is implemented while these choices and evidence remain under review.
