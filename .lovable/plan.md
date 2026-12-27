# Bucks: isolated research-only forward testing

## Purpose and boundaries

Record external predictions before entry, grade ten-session outcomes, and compare virtual portfolios. No real orders, executable imports, promotion, or changes to existing models/candidates/safety checks.

External training/simulations are reported complete, but the attached ZIP is an audit, not model results. Request manifests/summaries later; do not claim readiness or import historical forecasts.

No implementation yet. Delivery choice: an unattended external runner automates daily predictions, paper simulation, and forward testing together. Full build instructions will follow; this plan does not authorize implementation.

## Architecture review and required isolation

- The app uses BrowserRouter; add Bucks within its current routing/layouts.
- Current model control can archive production versions; the outcome scorer includes automatic retirement/promotion. Bucks must never invoke those write paths.
- Use separate model metadata, predictions, scoring, accounts, and ledgers rather than repurposing the current model system.
- Before implementation, revalidate existing table contents, access policies, registration scoping, provider adjustment support, and scheduling. Earlier architecture findings are not a substitute for these checks.
- Read existing owner holdings only to propose an inception snapshot. Never write simulated holdings back. Leave stock emails, portal, existing training, and safety checks untouched.

## Product behavior

Show **Research only — virtual Bucks, no brokerage orders**. Display equity/cash, coverage, models, outcomes, costs, drawdowns, and readiness. Separate historical claims from forward measurements; missing models remain visible.

## Required changes in implementation order

### 1. Metadata-only model registry

Record every external model family/version, dataset/feature/target versions, feature order, output type, external artifact digest/reference, training cutoff, calibration definition, reported historical metrics, and audit limitations. No executable models or historical prediction rows enter the app. New versions start new cohorts; never replace previous records or select versions using future results. Identify ensembles separately.

Preserve the historical contract:

```text
signal from completed session D
entry = next session open; entry day is held session 1
exit = held session 10 adjusted close
return = adjusted exit / consistently adjusted entry - 1
unit = fraction; 0.05 displays as 5%
```

Do not reuse legacy close-based percentage-point targets. Distinguish classifier probabilities, ranking scores, and expected returns.

### 2. Commit external daily predictions before entry

Models stay external in a dedicated unattended runner, separate from existing training. Colab remains the training environment, not the assumed always-on scheduler. The runner loads frozen external versions, builds past-only features, and submits every family's daily outputs. Missing runs stay missing.

Receive model/version, signal date, frozen universe, feature snapshot/digest and availability cutoff, output type/units, and all eligible predictions or explicit failures. Track every family's coverage, not only top picks.

Bind owner to the authenticated principal and server-stamp receipt. Use a versioned deadline before next regular open; proposed buffer: 15 minutes. Validate dates, securities, versions, finite scores, targets, and units. Client timestamps never prove timeliness.

Finalize each model/date batch atomically, including chunk completeness. Identical retries are idempotent; conflicts cannot replace it. Late batches remain visible but cannot create eligible forward grades/fills. Never backfill missed forecasts. Receipt proves commitment time, not external inference integrity; show that limitation.

Use dedicated scoped machine credentials/signatures and replay protection, not existing ML credentials. No private holdings go externally without approval.

### 3. Separate evidence and ten-session scoring

Use exchange sessions, holidays, early closes, and daylight-saving time. Freeze entry/exit session IDs on acceptance; never count elapsed days or compress missing bars.

Retain raw opens/closes, adjustment factors, volume, currency, provider/session/retrieval times, and actions. Confirm compatibility with training; never silently substitute raw closes. Fetch each security/session once.

Zero-volume bars, gaps, identity questions, or terminal events remain unavailable/unresolved, not invented fills. Provider corrections append evidence revisions without changing committed forecasts.

Grade after the actual tenth held session closes with valid evidence. Separate pending, late, missing entry, interior gap, unresolved exit, and scored. Store gross fraction returns, cost-adjusted results, entry/exit evidence, scoring time, and method version. Forecast grading is independent of account affordability.

Use bounded idempotent workers, locks, pagination, and checkpoints. Add one daily orchestration schedule after regular close and bounded retries only while work is outstanding, accommodating early closes/data finalization. No intraday polling or changes to existing schedules. The external runner commits signals after completed-session data is available; next-open fills are recorded later from actual opening evidence, never guessed at submission. Daily orchestration reconciles fills, marks portfolios, grades matured predictions, then accepts the next batch. Each phase checkpoints independently; failures cannot silently skip or duplicate trades. Missed entry windows expire rather than execute retroactively. Surface stale data, failed runs, and blocked simulations, with bounded retries and alerts. Runner hosting, secrets, dependencies, artifact checksums, schedule/timezone handling, and recovery instructions belong in the later build instructions; no assumption of free or guaranteed runner availability.

### 4. ARM-funded simulation and fair benchmarks

Initialize with user-confirmed current ARM shares and **zero cash**, valued using fresh inception evidence, not old screenshots. Cost basis is context, not starting equity.

Each model/benchmark gets an isolated comparison account with identical ARM/zero cash, not added funds in a combined account. No borrowing, leverage, shorts, deposits, negative cash, or proceeds reuse.

Freeze identical allocation/rebalance/cost rules. Initial ARM is a seasoned holding, not a new purchase on inception. Precommitted sales can fund purchases: execute sale, deduct costs, then buy only from available proceeds under an explicit settlement assumption. Never anticipate future sale proceeds.

A lot bought on session T cannot be sold on T, including emergency exits. Carry blocked exits to the next eligible session and disclose gap risk. Use decimal accounting/per-lot entry sessions; intents are internal simulations, never brokerage orders.

Benchmarks:
- **Hold ARM:** keep inception shares with corporate-action accounting.
- **SPY:** precommit first eligible ARM sale and SPY purchase from net proceeds; include conversion costs/cash residue.
- **Momentum:** frozen past-only price ranking, same universe, funding, costs, and trade eligibility.

Keep ten-session prediction grades separate from portfolio exits. Proposed first portfolio policy: scheduled next-open entries and tenth-held-session close exits with fixed cash/size rules. Later stop/target policies need separate versions; terminal returns cannot prove stop performance. Missing fills block dependent trades, not forecast records.

### 5. Performance and research readiness

Show all model versions' on-time/missing coverage, forecasts, matured/unresolved counts, gross/net returns, top-k quality, and calibration only for defined probability targets. Show account equity, realized/unrealized P/L, cash, exposure, turnover, costs, and peak-to-trough drawdown.

Compare ARM/SPY/momentum on identical dates with cost sensitivity. Separate overlapping prediction averages from funded compounded returns. Use time-block uncertainty and minimum distinct matured dates, not just correlated row counts.

Version an assessment of external evidence, contract alignment, timely coverage, identity/data quality, prospective history, calibration where applicable, benchmark-relative net returns, drawdowns, and cost robustness. Freeze thresholds before outcomes; unsupported checks stay pending/unknown. Historical results never substitute for forward observations.

Existing readiness checks stay unchanged; survivorship/identity warnings remain. Passing research checks cannot promote models or enable trading. No promotion controls or hidden transitions.

### 6. Validate before inception

Test early/late/conflicting receipts, every-family coverage, exact trading-session dates, units/adjustments, gaps/zero volume, retry idempotency, owner isolation, zero cash, funded trade ordering, same-day sale rejection, costs, benchmarks, drawdowns, and unknown readiness.

Verify Bucks writes leave existing candidate IDs/statuses, predictions, promotion paths, and schedules unchanged. Exercise unauthorized access and the research dashboard. No executable imports, broker calls, or promotion paths may exist.

## Technical details: isolated storage

Create new `public.bucks_` tables; do not modify existing model/portfolio tables:

| Table | Purpose |
|---|---|
| model_versions | Owner-scoped immutable external metadata/contracts, no executable artifacts |
| experiments | Cohort, frozen universe/target/cost/policy, inception |
| daily_runs | Model/date batch hashes, receipt/deadline, completeness/failures |
| predictions | Committed security/session outputs and provenance |
| market_evidence | Reusable dated prices/actions and revisions; no owner-private content |
| outcomes | Append-only scoring/evidence revisions |
| accounts | Model/benchmark accounts and initial ARM snapshot |
| ledger | Internal intents/fills, lot/cash effects, costs/rejections |
| equity_snapshots | Account/session equity, cash, exposure, drawdown, evidence status |

Every name above receives the `bucks_` prefix. Use owner-plus-entitlement reads, validated server-only financial/prediction writes, indexes for owners/FKs/sessions, immutable receipts, and secure credentials. Display timestamps locally. Archive rather than delete evidence. Migrations, new functions, and a `/bucks` page wait for implementation approval.

## Inputs before implementation

Delivery is confirmed. Before implementation, obtain all-family manifests/output schemas, feature/universe/adjustment contracts, a viable external runner host and data access, current ARM quantity/inception approval, and frozen policy/cost/readiness definitions. No historical model imports or broker connections. Full build instructions will follow.
