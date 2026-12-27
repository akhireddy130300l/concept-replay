# Bucks: isolated research-only forward testing

## Purpose and boundaries

Build a separate research workspace that records external historical models' predictions before entry, measures subsequent ten-session outcomes, and compares virtual portfolios. It must never place real orders, import executable historical models, promote models, or alter existing models/candidates/safety checks.

External training/simulations are reported complete, but the attached ZIP is an audit, not model results. Request manifests/summaries later; do not claim readiness or import historical forecasts.

No implementation yet. Daily external delivery awaits the user's answer.

## Existing architecture reviewed

- Add Bucks within existing React Router/layouts, not a new application stack.
- Read owner-scoped `portfolio_positions` only to propose an ARM inception snapshot; never write simulated positions back.
- Existing `model_versions` registration retires candidates by algorithm without dataset/target scoping; its previous-model lookup is broad. Use a new registry.
- Existing `score-prediction-outcomes` has legacy close-based scoring and automatic promotion. Bucks needs a separate scorer with no promotion path.
- Inspected backtest tables are empty, not owner-account ledgers, and default to 100,000 initial cash. Do not repurpose them.
- Current prediction/backtest reads are entitlement-based; Bucks needs owner isolation plus entitlement.
- Yahoo chart parsing lacks opening prices/adjustment factors and filters missing bars. It cannot implement the new labels unchanged.
- Leave current GitHub training workflow, stock emails, portal, and safety checks untouched.

## Product behavior

Show **Research only — virtual Bucks, no brokerage orders** throughout. Dashboard: account equity/cash/positions, model comparisons, daily coverage, ten-session outcomes, fills, costs, drawdowns, readiness reasons. Separate reported historical metrics from measured forward results. Missing models remain visible; a research leader is not approved or guaranteed profitable.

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

Models stay external. Await the user's delivery choice: user-run Colab, a separate unattended runner, or their existing daily process. Missing daily runs stay missing; Cloud cannot create model predictions without an external producer.

Receive model/version, signal date, frozen universe, feature snapshot/digest and availability cutoff, output type/units, and all eligible predictions or explicit failures. Track every family's coverage, not only top picks.

Bind owner to the authenticated principal and server-stamp receipt. Use a versioned deadline before next regular open; proposed buffer: 15 minutes. Validate dates, securities, versions, finite scores, targets, and units. Client timestamps never prove timeliness.

Finalize each model/date batch atomically, including chunk completeness. Identical retries are idempotent; conflicts cannot replace it. Late batches remain visible but cannot create eligible forward grades/fills. Never backfill missed forecasts. Receipt proves commitment time, not external inference integrity; show that limitation.

Machine submissions need a dedicated account-scoped credential/signature and replay protection, not current ML registry credentials. No private holdings are sent externally without approval.

### 3. Separate evidence and ten-session scoring

Use exchange sessions, holidays, early closes, and daylight-saving time. Freeze entry/exit session IDs on acceptance; never count elapsed days or compress missing bars.

A new evidence adapter retains raw opens/closes, adjusted closes/factors, volume, currency, provider, session/retrieval times, and corporate actions. Confirm provider/adjustments match training before launch; never silently substitute raw closes. Fetch each security/session once across all models/benchmarks.

Zero-volume bars, gaps, identity questions, or terminal events remain unavailable/unresolved, not invented fills. Provider corrections append evidence revisions without changing committed forecasts.

Grade after the actual tenth held session closes with valid evidence. Separate pending, late, missing entry, interior gap, unresolved exit, and scored. Store gross fraction returns, cost-adjusted results, entry/exit evidence, scoring time, and method version. Forecast grading is independent of account affordability.

Use bounded idempotent workers, locks, pagination, and checkpoints. Add one daily orchestration schedule after regular close and bounded retries only while work is outstanding, accommodating early closes/data finalization. No intraday polling or changes to existing schedules.

### 4. ARM-funded simulation and fair benchmarks

Initialize with user-confirmed current ARM shares and **zero cash**, valued using fresh inception evidence, not old screenshots. Cost basis is context, not starting equity.

Give each model version and benchmark an isolated counterfactual account with identical ARM shares/zero cash. These are comparisons, not added money in one combined portfolio. Prohibit borrowing, leverage, short sales, deposits, negative cash, and duplicate proceeds reuse.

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

Confirm daily external delivery, obtain all-family metadata/result manifests and output schemas, verify feature/universe/adjustment contracts and provider availability, confirm ARM quantity/inception, and freeze portfolio/cost/benchmark/readiness policies. Nothing is implemented while these choices and evidence remain under review.
