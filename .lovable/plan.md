# Bucks: complete automated research-only implementation

## Scope and approval

Implement after approval: an unattended external prediction runner, all 11 trained strategies, automated virtual buying/selling, real market evidence, ten-session forward grading, performance tracking, a glossy progress gauge, and achievement reports. No daily Colab operation.

Virtual money exclusively. No brokerage connections, real orders, automatic promotion, paid infrastructure, or public publishing. Preserve existing models/candidates, holdings, training, stock emails, portal, and safety checks. Research simulation does not mean trading readiness. Historical predictions never count as forward observations.

BucksHandoff.md supplies frozen policy v1, feature/calibration contracts, hashes, and historical reference results. SwingResults.zip is not yet supplied or inspected. Dependencies, artifact contents, data entitlement, and runner capacity require verification before activation.

## Architecture and isolation

The app uses BrowserRouter. Existing model control can archive production versions; its outcome scorer includes automatic retirement/promotion. Bucks must never invoke those paths. Recheck schema, permissions, and schedules before implementation. Add separate registry, intake, scorer, virtual ledger, `/bucks` page, and Python workflow.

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

After approval, create private Lovable Cloud artifact storage and an owner-only Bucks setup uploader. Upload original SwingResults.zip unchanged there. Attaching it here permits inspection, not permanent runner delivery. Never put it in public assets or source control. App storage holds inert files; only the isolated external runner loads executables, never the webpage or existing ML pipeline.

Verify archive SHA256 `9ddf94ba39e0d75704b7e93a7eca414ddf695a0615af60e015bc8169995f8c19` before extraction and all required member hashes from the handoff before joblib loading. Reject traversal, symlinks, and oversized entries; never run archive scripts. Hashes identify trusted bytes, not the safety of arbitrary pickle uploads.

Provide a dedicated private GitHub Actions workflow, scheduled Python 3.12 runs, manual dry run, pinned actions/dependencies, compatibility checks, and inference fixtures. Keep secrets in GitHub repository secrets and Lovable Cloud secrets, not chat. Give the runner owner/experiment-scoped credentials and temporary artifact access, never a service-role key. Obtain setup authorization before transferring the archive externally; do not log secrets, private holdings, or signed links.

Verify private-runner allowance and Alpaca SIP access. No paid purchases or silent provider downgrade. If required access/capacity is unavailable, mark setup blocked. Supply full upload, credential, workflow, data, recovery, and disable instructions during implementation.

## 2. Independent registry and all 11 strategies

Register metadata-only versions: BalancedRF, ExtraTrees, NeuralNet, ElasticNet, LightGBM, XGBoost, CatBoost, HistGB, Logistic, Ridge, Ensemble. Freeze artifact/dataset/feature/target/policy versions, training cutoff, calibration, output types, and evidence; never overwrite existing candidates.

Implement handoff `price_regime_18_v1` exactly: ordered float64 r1/r5/r10/r20/r60, vol5/vol20, range, intraday, volume_ratio, drawdown, trend, relative, spy5/spy20/spyvol, vix/vix5; clip [-10,100], then verified scaler transform. Validate rolling windows, sample standard deviation, raw/adjusted inputs, and missing sessions against external reference fixtures.

Ridge emits expected net fractional return. Other models use positive-class predict_proba followed by exact handoff sigmoid calibration; verify class order. Ensemble averages raw Logistic/ExtraTrees/HistGB/NeuralNet/LightGBM/XGBoost probabilities before its calibration. Preserve negative slopes and disclose them. Never combine Ridge scores with probabilities.

Target: completed-session signal, next-session adjusted open to tenth-held-session adjusted close; entry is held session 1. Returns are fractions. Probability target is gross adjusted return minus 0.0015 strictly above zero. Preserve legacy close-based percentage-point targets independently.

## 3. Real data, universe, and committed forecasts

Use Alpaca SIP raw OHLCV/all-adjusted close, adjusted SPY, and Cboe VIX on SPY sessions. Capture retrieval/availability times, raw/adjusted prices, actions, currency, and security identity. No invented prices or silent substitutions.

Monthly universe: prior month-end top 500 by trailing 63-session median positive raw close × volume, minimum 40 observations, raw close >=5. Reconcile collection-code candidates/ties or explicitly version prospective differences. After selection exclude DWT, FNGU, FXE, GLD, GLDM, PHYS, PSLV, QQQ, UWT without replacement. Require 61 uninterrupted positive-volume sessions for features. Retain identity, survivorship, historical-ranking, and terminal-payout limitations.

Create scoped authenticated `bucks-prediction-intake`; owner is server-bound. During implementation provide actual endpoint and runnable examples. Contract: experiment/model versions, batch ID, signal session, availability cutoff UTC, feature/universe digests, expected count, and ticker/security rows with output type and finite value or explicit failure. Return receipt ID, server timestamp, acceptance, and counts.

Finalize complete batches atomically; identical retries are idempotent, conflicts cannot replace receipts. Deadline: 15 minutes before next regular open, server-derived using exchange sessions. Late/missing forecasts remain visible but cannot create eligible grades or trades; never backfill them. Track every strategy’s universe and failures, not only picks. Receipt proves timing, not external inference integrity.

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

Use exchange holidays, early closes, daylight saving, and after-close data finalization. Dedicated workflow checkpoints: evidence ingestion, committed fills, settlement, equity marks, matured grading, inference, immutable receipt, and future intents. No intraday polling or edits to existing schedules.

Use locks, idempotency, pagination, and bounded outstanding-work retries, not a permanent retry sweeper. Surface delayed/missing runs. Inference failure never erases committed exits. Missed decision windows expire; do not manufacture backfilled forecasts.

Freeze entry/exit session IDs; gaps never compress ten held sessions. Record pending, late, missing entry, interior gap, unresolved exit, scored states; append evidence/grade revisions without rewriting forecasts. Forecast grading is independent of cash/selection. Store gross fraction, target-net result, execution costs, evidence, and method version separately.

## 6. Benchmarks, performance, and readiness

Independent comparison accounts each seed identical ARM/zero cash: individual models, holding ARM with actions, converted SPY after observed sale/settlement, and top-three 20-session momentum under matching universe/cost/funding/timing rules. Exclude them from gauge equity.

Show coverage, matured/unresolved grades, gross/net returns, realized/unrealized profit, exposure, turnover, costs, drawdown, and benchmark-relative results. Separate overlapping prediction means from funded compounded returns. Include 30bp/50bp round-trip sensitivity, probability calibration, Ridge error metrics, and time-block uncertainty.

Load verified historical summaries as labelled metadata only. Handoff reports no readiness certification, classifier AUC below 0.55, and unresolved historical limitations. Freeze research thresholds before future outcomes; unmet/unknown checks stay visible. Existing gates remain intact; research results never promote models or enable real trading.

## 7. Glossy gauge, attribution, and achievements

Mobile-first glass portfolio design: frosted layers, glossy highlights, Apple-style typography, restrained shine and smooth gauge/value animations, accessible labels, reduced-motion support. Show primary cash plus current holdings exactly once, including ARM. Track declines and stale/missing marks honestly.

Level 1 targets 1,000 Bucks (virtual points). First complete verified close >=1,000 permanently unlocks Level 2 targeting 2,500 and a dated immutable contribution report. Track Level 2 attainment; invent no further levels. Unknown valuations cannot unlock achievements; achievements add no capital.

Reconcile equity change to legacy ARM movement, ARM conversion costs, and each model’s net contribution: realized/unrealized gains, fees, actions, rounding. Never double-count conversion fees. Reports include evidence date, model attribution, costs, drawdown, and benchmark context. Levels never change allocations/risk.

## Technical delivery and validation

Create isolated `public.bucks_` records for metadata, experiments, batches, predictions, market/actions evidence, outcome revisions, accounts/allocations, intents/fills/lots/cash ledger, equity snapshots, achievements/reports. Owner-plus-entitlement reads, validated server-only financial writes, indexed foreign/session keys, pagination and aggregate dashboards, append-only evidence, soft archival, and scoped private artifact access.

Test archive safety/hashes, inference/calibration parity, universe/features, UTC/session deadlines, batch completeness/replay/conflicts, holidays/ten sessions, units/actions, settlement/zero cash, exact 11-way split, primary trade conflicts, costs/retries/missing exits, benchmark fairness, attribution, milestones, and unauthorized access. Confirm existing models/holdings/predictions/promotions/schedules unchanged. Exercise mobile/desktop dashboard and private runner end to end; report actual evidence and manual steps.

Deliver full runnable setup/recovery instructions. Until artifacts, credentials, SIP access, dependencies, private workflow, and on-time end-to-end dry run pass, show **Setup incomplete**; do not seed or claim automatic operation. Then seed once and label **Research only — virtual Bucks, no real orders**. Approval precedes implementation, migrations, and workflow activation.
