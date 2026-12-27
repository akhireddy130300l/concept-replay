# Bucks: complete automated research-only implementation

## Scope and approval

Implement the full Bucks experience after approval: an unattended external prediction runner, all 11 trained strategies, automated virtual buying/selling, real market evidence, prospective ten-session grading, portfolio tracking, and achievement reports. No daily Colab operation.

Use virtual money exclusively. No brokerage connections, real orders, automatic model promotion, paid infrastructure, or public publishing. Preserve the existing app, model candidates, training, stock emails, portal, and safety checks. Research simulation is allowed without claiming that models are trading-ready. No historical prediction may count as a forward observation.

The uploaded BucksHandoff.md supplies policy v1, feature/calibration contracts, hashes, and historical reference results. SwingResults.zip has not been supplied or inspected here. Its dependencies, archive contents, provider access, and runner capacity must be verified before activation.

## Architecture and isolation

The current app uses BrowserRouter. Existing model control can archive production versions and the outcome scorer includes automatic retirement/promotion; Bucks must not invoke these paths. Add a separate `/bucks` experience, metadata registry, prediction intake, scorer, financial ledger, and scheduled Python workflow. Recheck existing schema, permissions, and schedules before implementation. Never sync simulated positions into live portfolio records.

```text
Private trusted archive → unattended Python 3.12 runner
                            ↓ completed-session features, 11 strategies
Scoped authenticated intake → immutable on-time receipts
                            ↓ actual market evidence
Separate virtual ledger + ten-session scorer
                            ↓
Private Bucks dashboard, benchmarks, attribution, achievements
```

## 1. Private artifacts and unattended runner

Create private Lovable Cloud artifact storage and an owner-only Bucks setup uploader after approval. Upload the original SwingResults.zip unchanged there; an attachment here is suitable for inspection, not a permanent scheduled download source. Never place it in public assets or source control. Store executable artifacts only as inert private files; neither the web app nor existing ML pipeline loads them.

Pin archive SHA256 from the handoff: `9ddf94ba39e0d75704b7e93a7eca414ddf695a0615af60e015bc8169995f8c19`. Verify before extraction, reject unsafe paths/symlinks and oversized members, then verify every required member hash. Never run archive scripts. Load joblib only from the trusted verified original in an isolated runner; hashes identify bytes, not safety of arbitrary pickle files.

Use a dedicated private GitHub Actions workflow with scheduled Python 3.12 runs and a manual dry run, separate from existing training. Pin dependencies from the handoff, validate compatibility, run pip checks and inference fixtures, and pin workflow actions. Keep runner credentials in GitHub repository secrets and app credentials in Lovable Cloud secrets; never request chat credentials or give the runner a service-role key. Use owner/experiment-scoped authentication to obtain temporary private artifact access and submit predictions. Do not log credentials, signed links, or private holdings.

Provide full setup instructions for the private repository, artifact upload, scoped credentials, market-data access, scheduling, manual verification, recovery, and disabling the workflow. Require explicit setup authorization before transferring the archive to the runner. Verify private-runner allowance and SIP data entitlement; do not buy services or silently downgrade providers. If free capacity or required data access is unavailable, display blocked configuration rather than promise free operation.

## 2. All 11 independent historical strategies

Register metadata-only versions for BalancedRF, ExtraTrees, NeuralNet, ElasticNet, LightGBM, XGBoost, CatBoost, HistGB, Logistic, Ridge, and Ensemble. Freeze artifact digests, dataset/feature/target/policy versions, training cutoff, feature order, calibration, output types, and historical evidence. Never replace existing candidates or mix historical and legacy targets.

Use `price_regime_18_v1`, ordered float64 features from the handoff, clip to [-10,100], and transform using the verified scaler. Implement the exact r1/r5/r10/r20/r60, vol5/vol20, range, intraday, volume_ratio, drawdown, trend, relative, spy5/spy20/spyvol, vix/vix5 formulas. Test sample standard deviations, raw versus adjusted inputs, rolling windows, and missing sessions against trusted external fixtures.

Ridge emits expected net fractional return. Other estimators emit positive-class probability, then apply their exact handoff sigmoid calibration. Ensemble averages raw probabilities from Logistic, ExtraTrees, HistGB, NeuralNet, LightGBM, and XGBoost before its own calibration. Preserve negative calibration slopes and disclose them; never average Ridge with probabilities. Verify estimator class order and manifest/calibration consistency before inference.

Target: signal after completed session D, next-session adjusted open to tenth-held-session adjusted close; entry counts as held session 1. Returns are fractions. Probability target is gross adjusted return minus 0.0015 strictly above zero. Preserve legacy close-based percentage-point models unchanged.

## 3. Real data, universe, and committed forecasts

Use Alpaca SIP raw OHLCV and all-adjusted close, adjusted SPY, and Cboe VIX aligned to SPY sessions. Capture retrieval time, source, raw/adjusted evidence, corporate actions, security identity, and availability cutoff. No synthetic prices or silent provider substitutions.

Freeze monthly top 500 using prior month-end evidence: trailing 63-session median positive raw close times volume, at least 40 observations, raw close >=5. Reconcile candidate selection and tie rules with collection code; otherwise explicitly version prospective differences. After selection exclude DWT, FNGU, FXE, GLD, GLDM, PHYS, PSLV, QQQ, and UWT without replacement. Require 61 uninterrupted positive-volume sessions for features. Preserve survivorship, identity, terminal-payout, and historical-ranking warnings.

Implement a dedicated `bucks-prediction-intake` function with scoped authentication and server-bound owner. Supply its actual deployed endpoint and runnable request example during implementation. Contract includes experiment/model versions, batch ID, signal session, availability cutoff UTC, feature/universe digests, expected count, and ticker/security rows with output type and finite value or explicit failure. Response includes receipt ID, server timestamp, acceptance status, and counts.

Finalize complete batches atomically; identical retries are idempotent and conflicts cannot replace receipts. Deadline is 15 minutes before the next regular open, derived server-side from the exchange calendar. Late or missing batches remain visible but cannot create eligible forward trades or grades. Never backfill missed forecasts. Track every strategy's eligible universe, successes, and failures, not only top picks. Receipt time proves commitment, not independent external inference integrity.

## 4. Primary ARM-funded virtual portfolio

Seed once at the first validated session close with exactly 1.718558 virtual ARM shares and zero cash. Mark at fresh market evidence; 437.32 per share is historical cost context only. No live holdings sync, deposits, leverage, shorts, borrowing, or bonus points.

Create one primary ledger with 11 equal fractional strategy allocations. Split the original shares once using decimal arithmetic and deterministic residual accounting; never duplicate capital. Independent model comparison accounts and ARM/SPY/momentum benchmarks are excluded from the primary total and gauge.

Policy `research_only_v1`:
- After an allocation's first complete valid batch, precommit sale of its seeded ARM at the next regular open. Observe its actual fill and deduct costs; proceeds become available the next session.
- Once funded, use fresh after-close forecasts for next-open purchases. Choose top 3 per strategy by descending calibrated output (Ridge net fraction), then ticker ascending; split available allocation cash equally including costs. With fewer than three valid candidates, retain unused slots as cash.
- Reserve funds before execution. No overlapping cycles within an allocation. Exit at tenth-held-session close. Missing forecasts block new decisions, never erase scheduled exits.
- Enforce no same-day round trips per lot and no same-symbol opposite trades anywhere in the primary on the same session. Prioritize scheduled exits; skip conflicting entries and show idle cash. Coordinate seeded ARM sales across all allocations.
- Charge provisional combined friction 0.00075 per side on raw cash fills; account for corporate actions explicitly. Adjusted prediction returns and realized cash accounting remain separate.
- Do not invent fills. Precommit intent before its execution session; later recording uses dated observed prices, not decisions made after seeing those prices. Missing/zero-volume evidence blocks execution; uncertain fills stay unresolved. Missed decisions never execute retroactively.

No goal-driven risk increases or extra stop/target policies. Policy v1's fixed ten-session exits supersede earlier suggested emergency/stop proposals; any later change needs a new prospective policy version. Explain gap and loss risk without guaranteeing protection.

## 5. Automated operation and ten-session grading

Schedule after completed-session data finalization, using an exchange calendar for holidays, early closes, and daylight saving. Use checkpoints for market ingestion, evidence validation, previously committed fills, settled cash, portfolio marks, matured grading, inference, receipts, and future intents. No intraday polling or changes to existing schedules.

Retry only bounded outstanding work with locks/idempotency; do not create a permanent retry sweeper. Surface missed/delayed runs and stale data. Scheduled exits survive inference failure. Actual tenth-held-session grading uses frozen entry/exit session IDs; gaps never compress the horizon. Preserve pending, late, missing entry, interior gap, unresolved exit, and scored states. Append evidence/scoring revisions without rewriting forecasts.

Daily forecast grading is independent of portfolio cash or selected trades. Store gross fraction, target-net result, raw execution costs separately, evidence references, and method version. No historical result becomes a prospective observation.

## 6. Benchmarks, performance, and honest readiness

Independent comparison accounts each start with identical ARM shares and zero cash. Compare holding ARM with actions, converting ARM into SPY after observed sale/settlement, and top-three 20-session momentum with the same universe, funding, cost, and timing rules. Keep hypothetical accounts separate from the funded primary total.

Show per-strategy coverage, grades, net returns, realized/unrealized profit, exposure, turnover, costs, drawdown, and benchmark-relative results. Distinguish overlapping top-three means from funded compounded returns. Add 30bp/50bp round-trip sensitivity, probability calibration where valid, Ridge error metrics, and time-block uncertainty.

Import historical summary evidence as labelled metadata only after archive verification. Handoff reports no readiness certification, classifier AUC below 0.55, and unresolved historical limitations; do not reinterpret these as passing gates. Freeze research thresholds before forward outcomes. Keep unmet/unknown checks visible and existing readiness unchanged. Research checks never authorize promotion or real trading.

## 7. Glossy gauge, attribution, and achievements

Build a mobile-first premium glass portfolio experience: frosted layers, glossy highlights, Apple-style typography, restrained shine, smooth number/gauge animation, accessible labels, and reduced-motion support. Show primary cash plus current holdings exactly once, including remaining ARM. Track declines, not only gains; show stale/missing valuations honestly.

Level 1 targets 1,000 Bucks (virtual points); the first verified complete close at or above 1,000 permanently unlocks Level 2 targeting 2,500 and an immutable dated contribution report. Track Level 2 attainment without creating unspecified future levels. No rewards add capital. Unknown valuations cannot unlock achievements.

Reconcile inception-to-current equity change into legacy ARM movement, ARM conversion costs, and each model's net contribution, including realized/unrealized gains, fees, actions, and rounding. Avoid charging conversion costs twice. Reports show evidence date, model attribution, drawdown, costs, and benchmark context; levels never change allocations or risk.

## Technical implementation and checks

Create isolated `public.bucks_` tables for model metadata, experiments, daily batches, predictions, evidence/actions, outcomes, accounts/allocations, intents/fills/lots/cash ledger, equity snapshots, achievements, and reports. Add owner-plus-entitlement access, server-only financial writes, indexed foreign keys/session keys, pagination, aggregate dashboard queries, append-only evidence, and soft archival. Private artifact access must use owner/experiment authorization.

Test hashes/extraction safety, inference/calibration parity, universe/features, UTC/session deadlines, batch completeness/replay/conflicts, holidays, ten held sessions, raw/adjusted labels, actions, zero cash and settlement, exact 11-way capital split, cross-strategy conflicts, costs, retries, missing exits, benchmarks, attribution reconciliation, milestones, and unauthorized access. Verify original models, predictions, promotions, holdings, and schedules remain unchanged. Exercise the running dashboard on mobile/desktop and the private runner end to end; report actual test evidence.

Deliver full runnable setup and recovery instructions. Until artifact, credentials, SIP entitlement, dependency parity, private workflow, and an on-time end-to-end dry run are verified, show **Setup incomplete** and do not seed or claim automation works. Thereafter seed once and show **Research only — virtual Bucks, no real orders** throughout. No implementation, migration, paid service, or publication occurs before approval.
