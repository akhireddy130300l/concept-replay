# Historical audit review: requirements before Colab training

## Verdict

**This is sufficient evidence to prepare an exploratory historical experiment, not evidence of trading readiness.** Use a separate price-and-market-regime model in Google Colab. Keep the existing models unchanged and all readiness checks active.

No application code, database records, schedules, or candidates were changed. This review does not authorize model import or automatic paper trading.

## What I could verify

I read all files in `SwingAudit.zip` and recomputed the available summary totals. The package contains summaries and two ten-row samples, **not the full training dataset**.

| Finding | Assessment |
|---|---|
| 7,729 candidates; 7,308 with history | Reproduced from coverage: 370 invalid-symbol rejections and 51 other candidates without usable history. |
| 1,133 final symbols; 2,434,664 prices | Reported by the supplied audit; full prices are absent, so I cannot independently rerun this check. |
| 1,216,750 completed returns | Reproduced from yearly and ticker summaries. The reported zero mismatches verify arithmetic, not independent market-price accuracy. |
| 117 months of 500 members | Reproduced: April 2017–December 2026. Price/context history starts in January; eligible monthly signals do not. |
| Zero duplicates; complete SPY/VIX alignment | Reported by the audit; full price/context files are needed to independently reproduce these checks. |
| Other target statuses | Reproduced: 5,000 pending, 667 unresolved exits, 80 missing entries, 62 interior gaps; 1,222,559 signal rows overall. |
| 63 flagged symbols | Reproduced: 44,945 completed labels, about 3.69% of completed labels. Overlapping flags: 28 identity checks, 46 long breaks, nine instrument candidates. |

The last observed market date is **December 24, 2026**, despite a requested end date of December 25; that alone is not evidence of a missing session.

Other audit findings: 24,142 zero-volume price rows, including 217 in-universe rows; 13 member-months without positive-volume bars; 34 extra VIX dates outside the 2,509 SPY sessions.

## Comparison with the current ML architecture

### The targets are not interchangeable

The current scorer anchors entry to the prediction-session close and exits at the close ten subsequent sessions later. Returns are percentage points. A label can be positive when final return exceeds 2 percentage points **or** interim maximum gain reaches 3 percentage points. The trainer maps positive to 1 and negative/flat to 0. An older historical labeling helper additionally checks target/stop flags.

The historical audit instead defines:

```text
signal after session D
entry = next session open × (entry-day adjusted close / entry-day close)
exit = adjusted close on held session 10
return_10d = exit / adjusted_entry - 1
```

Entry day is held session one. Historical `0.05` means 5%; the existing return representation would be `5.0`.

**Multiplying by 100 fixes units, not the different entry timing or classification.** Never place these historical labels in existing outcome fields or claim directly comparable classifier accuracy.

### Features and evaluation need their own contract

The current trainer expects price/technical features plus news, analyst, company, sector, and rule-derived descriptors. The historical files lack those non-price inputs. Use a separate price/regime contract rather than filling absent historical news or ratings with zeros or current values.

The trainer already has chronological train, selection, calibration, test regions, shared walk-forward folds, and training-only preprocessing. Its purge is a fixed calendar-day gap; this historical track needs exact exit-date overlap checks at every boundary, keeping all symbols from one signal date together.

Existing economic metrics subtract **0.15 percentage points** per trade, equivalent to **0.0015** as a fraction. The readiness EV threshold of **0.01 percentage points** converts to **0.0001**. These are unit conversions, not new recommended thresholds. A separate policy must specify units and appropriate benchmarks explicitly.

### Important model-isolation blocker

I found that `register_model` retires older candidates by **algorithm**, without scoping retirement to model identity, dataset version, or target. The previous-model lookup also lacks dataset/horizon filtering.

Therefore **different dataset versions or names alone do not protect existing candidates**. Keep Colab outputs offline. Before a later import, replacement, previous-model selection, predictions, scoring, and performance views must be scoped to the correct track/target and tested to preserve existing IDs/statuses. No registry change is proposed now.

## Requirements before fitting external models

### 1. Reproducible input and independent versions

Bring the full prices, labels, membership, SPY/raw and adjusted SPY, VIX, assets, settings, and collection/audit scripts into your Colab workspace. Include file checksums, extraction timestamp, adjustment settings, provider/feed, schemas, trading calendar, and deterministic universe ranking/tie rules. The attached samples cannot validate the full joins or feature calculations.

Keep raw files immutable and log every transformation/exclusion. Version dataset, target, features, experiment, and evaluation policy independently. Suggested historical target: `next_open_to_held_session_10_close_v1`, with `return_unit=fraction`. Leave existing versions untouched.

### 2. Identity, instruments, and executable observations

Use dated security/issuer identity mappings. Separate reused ticker histories before rolling calculations; a long gap is a review flag, not proof of reuse. Reset windows across unverified identity changes rather than joining unrelated companies.

Define common-stock eligibility, including treatment of ADRs/share classes, before universe ranking. The nine flagged candidates are DWT, FNGU, FXE, GLD, GLDM, PHYS, PSLV, QQQ, and UWT. This heuristic is not exhaustive instrument certification.

Preserve flagged records in the audit. Exploratory fitting may use verified eligible segments with disclosed exclusions and sensitivity comparisons. Do not blanket-delete flagged companies and call the result unbiased.

Treat zero-volume bars as unavailable execution evidence. Distinguish provider gaps from non-trading sessions; never forward-fill executable entries/exits or let missing bars shorten the ten-session horizon.

### 3. Missing outcomes and survivorship limitations

Keep pending, unresolved exits, missing entries, and interior-gap targets out of supervised fitting, but retain counts/exposure in reports. Recover terminal proceeds only with dated, supported corporate-action evidence; never invent payouts.

The 667 unresolved exits represent about 0.055% of signal rows, but concentration near disappearing securities matters more than the percentage. Omitting them can omit important losses/events. Report explicit sensitivity assumptions separately, without recording them as verified outcomes.

The audit cannot reproduce top-500 rankings against all excluded candidates because never-selected price histories are absent. Membership arithmetic is not proof of a complete historical investable universe. Dated listing records, identity verification, and missing/delisted coverage remain necessary before removing the point-in-time warning. Adding only famous failures is not a valid repair.

### 4. Adjustments and information timing

Confirm split/dividend adjustment conventions and sample-check corporate actions and representative prices independently where feasible. The scaled opening price is a research-return convention, not a literal cash fill. Future portfolio accounting needs compatible share/action treatment and must not count dividends twice.

Prefer historical returns and consistent adjusted ratios over retrospectively adjusted absolute price levels as inputs. Validate adjustment consistency across OHLC, volume, and dollar-volume ranks; do not mix incompatible adjusted prices and volumes.

Only use information available before the next opening. Same-day stock/SPY/VIX closes require an after-close decision cutoff and availability assumption; otherwise lag them. Calendar alignment alone does not prove availability. Never fill earlier context with future observations.

Apply monthly membership only during its effective month using prior-month evidence. Disclose the early minimum-40 versus full-63-session lookback/warm-up policy. Future membership, coverage-end dates, target status, later-derived review flags, and exit fields must never become predictors.

### 5. Freeze the target, splits, and benchmarks

Start with past-only momentum, volume, volatility, technical ratios, and SPY/VIX context within verified identity segments. Pre-membership history may support rolling features; prediction eligibility must use the contemporaneous membership, not all symbols ever selected.

Recommended primary experiment: rank expected ten-held-session net returns. If classifiers are included, explicitly define a separate binary target, such as positive return after fixed costs; do not reuse the old interim-gain classification. Freeze costs, targets, thresholds, and features before test access.

Use expanding walk-forward development folds, distinct probability calibration, and a locked final test. Proposed dates: development through 2023, calibration in 2024, held-out 2025–2026, subject to sufficient eligible rows. Purge earlier rows whose exits are on or after the next region's first signal, with a documented embargo. Fit scaling, imputation, selection, and tuning inside the appropriate training fold only.

Report classifier ROC/PR-AUC, Brier/calibration scores, daily top-k returns, costs, turnover, drawdowns, and year/regime performance. Overlapping labels and same-date stocks are correlated: 1.2 million rows are not independent trades. Use time-block uncertainty estimates covering at least the horizon and a non-overlapping robustness check.

Use price/momentum and investable SPY/cash baselines under identical target, universe, dates, costs, and funding rules. These files cannot faithfully recreate the legacy news/rule baseline; label substitutes honestly rather than claiming the legacy baseline gate passed.

### 6. Affordable Colab experiment and return package

Begin with validation and a bounded chronological smoke test, then regularized linear models and a small LightGBM run. Expand algorithms only after the pipeline passes and useful out-of-sample evidence appears; avoid large ten-model searches initially.

Use compact columnar working files, explicit types, bounded workers, checkpoints, fixed seeds, and pinned versions. Preserve all years/regimes and do not repeatedly select models using test results.

Return the executed notebook/script, manifests, exclusions, split dates, held-out predictions, metrics by year/regime, cost sensitivity, fitted preprocessing/calibrator, and artifact checksums. Include no credentials. Review executable artifact provenance before loading; arbitrary pickle files are unsafe to import.

## Readiness remains separate

The current foundation policy requires three usable walk-forward folds, ROC-AUC ≥0.55 in walk-forward and held-out tests, independent calibration, held-out calibration error ≤0.10, economic return above its threshold and rule baseline, and a verified point-in-time universe. The trainer explicitly carries the survivorship warning. Dataset size does not waive these checks.

Exploratory training can proceed after fitting prerequisites are documented while historical coverage remains imperfect; promotion stays blocked. We do not need every algorithm to pass, and no amount of data guarantees that any algorithm will pass.

Later portfolio replay also needs cash conservation, actual execution costs, existing ARM holdings with zero added cash, no same-day buy/sell, and no reuse of proceeds across overlapping positions. Ten-session return labels cannot prove stop/target behavior or intraday fill order. Daily bars require a conservative ambiguity policy; gaps cannot fill at unreachable stop prices.

## Recommended next handoff

Prepare a **Colab data-preparation and evaluation specification**, not a live model import. First obtain the full files and collection/adjustment scripts; settle identity, eligibility, availability, target, and split contracts. Build the external experiment only after implementation is authorized.
