# Historical audit review: requirements before Colab training

## Verdict

**Prepare an exploratory price/regime model in Colab; trading readiness is not established.** Keep existing models and safety checks unchanged.

No app code, database records, schedules, or candidates were changed. No model import or trading is authorized.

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

### Features, evaluation, and units

The current trainer expects price/technical inputs plus news, analyst, company, and sector information absent from this dataset. Use a separate price/regime contract; do not fill missing history with zeros or current values.

The trainer separates chronological training, selection, calibration, and test regions, uses shared walk-forward folds, and fits preprocessing on training data. Its fixed calendar-day purge needs exact exit-date overlap checks for this track.

Current round-trip friction is **0.15 percentage points = 0.0015 as a fraction**. Its EV readiness threshold is **0.01 percentage points = 0.0001**. These are conversions, not proposed new thresholds. Historical evaluation needs explicitly versioned units and benchmarks.

### Important model-isolation blocker

I found that `register_model` retires older candidates by **algorithm**, without scoping retirement to model identity, dataset version, or target. The previous-model lookup also lacks dataset/horizon filtering.

Therefore **different dataset versions or names alone do not protect existing candidates**. Keep Colab outputs offline. Before a later import, replacement, previous-model selection, predictions, scoring, and performance views must be scoped to the correct track/target and tested to preserve existing IDs/statuses. No registry change is proposed now.

## Requirements before fitting external models

### 1. Reproducible inputs and independent versions

Colab needs the full prices, labels, membership, SPY/raw and adjusted SPY, VIX, assets, settings, and collection/audit scripts. Include checksums, extraction timestamp, adjustment settings, schemas, trading calendar, and deterministic universe ranking/tie rules. Samples cannot validate full joins/features.

Keep raw files immutable and log exclusions. Independently version dataset, target, features, experiment, and evaluation policy. Suggested target: `next_open_to_held_session_10_close_v1`, with `return_unit=fraction`. Existing versions remain untouched.

### 2. Identity, instruments, and executable bars

Use dated security/issuer mappings; separate reused ticker histories and reset rolling windows across unverified identity changes. Long gaps alone do not prove reuse.

Define stock eligibility, including ADRs/share classes, before ranking. The nine flagged instruments are DWT, FNGU, FXE, GLD, GLDM, PHYS, PSLV, QQQ, and UWT; the heuristic is not exhaustive certification.

Preserve flagged records in the audit. Fit verified segments with disclosed exclusions and sensitivity comparisons, not blanket company deletion. Zero-volume bars cannot establish executable fills. Distinguish provider gaps from non-trading sessions; never forward-fill entries/exits or shorten the holding horizon.

### 3. Missing outcomes and survivorship

Exclude pending, unresolved-exit, missing-entry, and interior-gap targets from fitting, but preserve counts/exposure. Recover terminal proceeds only from dated corporate-action evidence; never invent payouts. The 667 unresolved exits are about 0.055% of signal rows, but concentration near disappearing securities can bias results. Report sensitivity assumptions separately.

Never-selected price histories are absent, so top-500 rankings against all excluded candidates cannot be reproduced. Dated listings, identities, and missing/delisted coverage are needed before removing the point-in-time warning. Adding only famous failures is not a valid repair.

### 4. Adjustments and information timing

Confirm split/dividend adjustments; sample-check actions and market prices independently where feasible. Scaled opening prices are a return convention, not literal cash fills. Future accounting must handle shares/actions without double-counting dividends.

Prefer historical returns/ratios over retrospectively adjusted absolute levels. Validate consistent OHLC/volume adjustments and dollar-volume ranks.

Use only information available before the next open. Same-day stock/SPY/VIX closes require an after-close cutoff and availability assumption; otherwise lag them. Alignment alone does not prove timely availability; never fill context from future observations.

Apply membership only in its effective month using prior-month evidence. Disclose the early minimum-40 versus full-63-session lookback. Exclude future membership, coverage ends, target status, later-derived review flags, and exit fields from predictors.

### 5. Modeling and fair evaluation

Use past-only momentum, volume, volatility, technical ratios, and SPY/VIX context within verified identity segments. Pre-membership history may support features; prediction eligibility must use contemporaneous membership, not all symbols ever selected.

Recommend ranking expected ten-held-session net returns. For probability models, freeze a separate binary target such as positive return after fixed costs. Do not reuse the old interim-gain classification. Freeze costs/features/thresholds before test access.

Use expanding walk-forward development folds, distinct calibration, and a locked test. Proposed dates: development through 2023, calibration in 2024, test in 2025–2026, subject to sufficient eligible rows. Purge earlier rows with exits on or after the next region's first signal; document an embargo and keep all symbols on each signal date together. Fit preprocessing/tuning only in training folds.

Report ROC/PR-AUC, Brier/calibration, daily top-k returns, costs, turnover, drawdowns, and year/regime performance. Correlated ten-session labels are not independent trades: use time-block uncertainty estimates covering at least the horizon and non-overlapping robustness checks.

Compare price/momentum and SPY/cash baselines using identical targets, dates, universe, costs, and funding. Missing historical news/rule inputs prevent faithful legacy-baseline reproduction; do not record a substitute as passing that gate.

### 6. Affordable Colab experiment

Start with validation and a bounded chronological smoke test, then regularized linear models and a small LightGBM run. Expand algorithms only after useful out-of-sample evidence; avoid large ten-model searches initially.

Use compact working files, explicit types, bounded workers, checkpoints, fixed seeds, and pinned versions. Preserve years/regimes and never repeatedly select models using test results.

Return the executed notebook/script, manifests, exclusions, split dates, held-out predictions, year/regime metrics, cost sensitivity, fitted preprocessing/calibrator, and artifact checksums. Include no credentials. Review artifact provenance before loading executable models; arbitrary pickles are unsafe.

## Readiness and later paper trading

Current gates require three usable walk-forward folds, ROC-AUC ≥0.55 in walk-forward and held-out tests, independent calibration, held-out calibration error ≤0.10, economic return above its threshold and rule baseline, and a verified point-in-time universe. The trainer explicitly carries the survivorship warning. None is waived.

Exploratory training can proceed once fitting prerequisites are documented while coverage remains imperfect; promotion stays blocked. Not every algorithm needs to pass, and additional data guarantees no model's success.

Later portfolio replay separately needs cash conservation, actual costs, existing ARM holdings with zero added cash, no same-day buy/sell, and no reuse of proceeds across overlapping positions. Return labels alone cannot prove stop/target behavior: daily bars need conservative ambiguity handling, and gaps cannot fill at unreachable stop prices.

## Next handoff

Prepare a Colab data-preparation/evaluation specification, not a live import. Obtain full files and adjustment/collection scripts, settle the contracts above, then implement the external experiment only when authorized.
