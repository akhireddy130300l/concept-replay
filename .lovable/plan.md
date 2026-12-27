# Bucks: complete automated research-only implementation

## Scope and approval

Implement after approval: an unattended external prediction runner, all 11 trained strategies, automated virtual buying/selling, real market evidence, ten-session forward grading, performance tracking, a glossy progress gauge, and achievement reports. No daily Colab operation.

Virtual money only; no brokerage, real orders, promotion, paid infrastructure or publishing. Preserve existing models, holdings, training, emails, portal and gates. Research is not readiness; historical forecasts never count as forward.

Use BucksHandoff.md policy/contracts/hashes. SwingResults.zip remains uninspected; verify artifacts, dependencies, data and runner access before activation.

## Architecture and isolation

Add separate registry, intake, scorer, ledger, `/bucks` page, and Python workflow within existing BrowserRouter. Existing model control/scoring can archive or promote models; never invoke those paths. Recheck schema, access, and schedules first.

```text
Private verified archive → unattended Python 3.12 runner
                            ↓ completed-session features, 11 strategies
Scoped authenticated intake → immutable on-time forecasts
                            ↓ observed market evidence
Separate virtual ledger + ten-session scorer
                            ↓
Private gauge, attribution, benchmarks, achievements
```

## 1. Private artifacts and unattended setup

Create private Lovable Cloud storage and an owner-only setup uploader after approval. Upload original SwingResults.zip unchanged there; chat attachments are inspection-only. No public assets/source-control copies. Store inert files; only the isolated runner loads models.

Verify archive SHA256 `9ddf94ba39e0d75704b7e93a7eca414ddf695a0615af60e015bc8169995f8c19` before extraction and all required member hashes from the handoff before joblib loading. Reject traversal, symlinks, and oversized entries; never run archive scripts. Hashes identify trusted bytes, not the safety of arbitrary pickle uploads.

Provide private GitHub Actions, Python 3.12, scheduled/manual dry runs, pinned actions/dependencies, compatibility checks and fixtures. Store secrets in GitHub/Lovable Cloud, not chat. Use scoped credentials/temporary archive access, never service-role keys. Authorize external transfer; redact private logs.

Verify free runner capacity/SIP entitlement; otherwise show blocked setup. No purchases/provider downgrade. Deliver upload, credential, workflow, data, recovery and disable instructions.

## 2. Independent registry and all 11 strategies

Register metadata-only versions: BalancedRF, ExtraTrees, NeuralNet, ElasticNet, LightGBM, XGBoost, CatBoost, HistGB, Logistic, Ridge, Ensemble. Freeze artifact/dataset/feature/target/policy versions, training cutoff, calibration, output types, and evidence; never overwrite existing candidates.

Implement all 18 ordered float64 `price_regime_18_v1` features exactly as in the handoff; clip [-10,100], then verified scaler. Fixture-test formulas, rolling windows, sample standard deviation, adjustments and missing sessions.

Ridge emits expected net fractional return. Other models use positive-class predict_proba followed by exact handoff sigmoid calibration; verify class order. Ensemble averages raw Logistic/ExtraTrees/HistGB/NeuralNet/LightGBM/XGBoost probabilities before its calibration. Preserve negative slopes and disclose them. Never combine Ridge scores with probabilities.

Target: completed-session signal, next-session adjusted open to tenth-held-session adjusted close; entry is held session 1. Returns are fractions. Probability target is gross adjusted return minus 0.0015 strictly above zero. Preserve legacy close-based percentage-point targets independently.

## 3. Real data, universe, and committed forecasts

Use Alpaca SIP raw OHLCV/all-adjusted close, adjusted SPY, and Cboe VIX on SPY sessions. Capture retrieval/availability times, raw/adjusted prices, actions, currency, and security identity. No invented prices or silent substitutions.

Monthly universe: prior month-end top 500 by trailing 63-session median positive raw close × volume, minimum 40 observations, raw close >=5. Reconcile collection-code candidates/ties or explicitly version prospective differences. After selection exclude DWT, FNGU, FXE, GLD, GLDM, PHYS, PSLV, QQQ, UWT without replacement. Require 61 uninterrupted positive-volume sessions for features. Retain identity, survivorship, historical-ranking, and terminal-payout limitations.

Implement scoped `bucks-prediction-intake` with server-bound owner. Publish deployed endpoint/examples during implementation. Require handoff receipt v1 fields, finite outputs/explicit failures, and completeness; return server-stamped receipt/status/counts.

Atomic batches: idempotent retries, no conflicting replacements. Server deadline: 15 minutes before next regular open. Late/missing forecasts stay visible, not eligible or backfilled. Track every strategy/universe/failure. Receipt proves timing, not inference integrity.

## 4. One ARM-funded primary portfolio

Seed once at first validated close: exactly 1.718558 virtual ARM shares, zero cash, fresh market mark. Historical cost 437.32/share is context only. No live holdings sync, deposits, bonus capital, leverage, shorts, borrowing, or negative cash.

Split original capital once into 11 equal fractional allocations with decimal residual accounting. Comparison accounts never inflate the primary total. Freeze `research_only_v1`:
- After each allocation’s first complete valid batch, precommit seeded ARM sale at next regular open. Observe fill/costs; proceeds become available next session.
- Once funded, use fresh after-close forecasts for next-open purchases. Top three per strategy: descending calibrated score (Ridge net fraction), then ticker ascending; equal cash slots including costs. Unfilled slots remain cash.
- Reserve cash; no overlapping cycles per allocation. Sell at tenth-held-session close. Missing signals block new decisions, never scheduled exits.
- No same-day lot round trips; no same-symbol opposite trades anywhere in primary on the same session. Prioritize scheduled exits, skip conflicting entries, report idle cash. Coordinate seeded ARM sales across allocations.
- Friction: 0.00075 per side on raw cash fills; explicit corporate actions. Keep adjusted prediction labels separate from cash accounting.
- Precommit intents before execution sessions; record later only from observed prices. Gaps/zero volume block fills; uncertain executions stay unresolved. Never retroactively choose trades or spend anticipated proceeds.

Fixed ten-session exits supersede earlier proposed stops/circuit breakers. Later policy changes require new prospective versions. Goals cannot modify risk; losses/gaps remain possible.

## 5. Daily automation and independent grading

After finalized session data, checkpoint evidence, committed fills, settlement, equity, grades, inference, receipts and future intents. Respect holidays/early closes/daylight saving. No intraday polling or existing-schedule changes.

Use locks, idempotency, pagination, and bounded outstanding-work retries, not a permanent retry sweeper. Surface delayed/missing runs. Inference failure never erases committed exits. Missed decision windows expire; do not manufacture backfilled forecasts.

Freeze session IDs; gaps never compress ten held sessions. Preserve pending/late/missing-entry/gap/unresolved/scored states and append revisions. Grade independently of cash/selection; separate gross fraction, target-net, execution costs, evidence and method.

## 6. Benchmarks, performance, and readiness

Independent comparison accounts each seed identical ARM/zero cash: individual models, holding ARM with actions, converted SPY after observed sale/settlement, and top-three 20-session momentum under matching universe/cost/funding/timing rules. Exclude them from gauge equity.

Show coverage, grades/gaps, gross/net profit, exposure, turnover, costs, drawdown and benchmarks. Separate overlapping means from funded returns. Include 30bp/50bp sensitivity, calibration, Ridge errors and time-block uncertainty.

Historical summaries are metadata only. Handoff classifier AUC is below 0.55 with unresolved limitations, not readiness. Freeze prospective thresholds; show unmet/unknown checks. Preserve existing gates; never promote or enable real trading.

## 7. Glossy gauge, attribution, and achievements

Mobile glossy glass gauge: frosted highlights, Apple typography, smooth animation, accessibility/reduced motion. Count primary cash/holdings once including ARM; show declines and stale/missing marks.

Level 1 targets 1,000 Bucks (virtual points). First complete verified close >=1,000 permanently unlocks Level 2 targeting 2,500 and a dated immutable contribution report. Track Level 2 attainment; invent no further levels. Unknown valuations cannot unlock achievements; achievements add no capital.

Reconcile equity change to legacy ARM, conversion costs, and model realized/unrealized gains, fees, actions and rounding; no double-counting. Dated reports include attribution, costs, drawdown and benchmarks. Goals never alter risk.

## Technical delivery and validation

Use new `public.bucks_` tables: metadata, experiments, batches/predictions, evidence/actions/outcomes, accounts/allocations, intents/fills/lots/cash, equity, achievements/reports. Owner-plus-entitlement reads, server-only writes, indexes, pagination/aggregates, append-only evidence, soft archival and private artifact access.

Test archive/inference parity, universe/features, deadlines/receipts, ten sessions, adjustments/actions, zero-cash settlement, 11-way split, conflicts, costs/retries/gaps, benchmarks, attribution, milestones and access. Verify existing model/portfolio/schedule isolation. Exercise runner and mobile/desktop app; report checks/manual steps.

Deliver runnable setup/recovery instructions. Show **Setup incomplete** until artifacts, credentials, SIP, dependencies, workflow and on-time dry run pass; only then seed once. Label **Research only — virtual Bucks, no real orders**. Approval precedes implementation/activation.
