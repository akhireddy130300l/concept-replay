# Historical stock audit review and external training requirements

## Conclusion

The audit is a substantial improvement in research coverage. It supports preparing a separate price-and-market-regime experiment in Google Colab. It does **not** establish that any model is trained, profitable, or ready for automated paper trading.

No application code, data, schedules, candidates, or readiness checks should change during this review. External training should remain offline; importing models is a separate, later decision.

## What this package actually establishes

I read every file in `SwingAudit.zip` and recomputed the available summary totals. The archive contains audit summaries and two ten-row samples, **not the full training dataset**.

| Finding | Assessment |
|---|---|
| 7,729 candidates; 7,308 with usable history | Reproduced from `coverage.csv`. There are 370 invalid-symbol rejections and 51 other candidates without usable history. |
| 1,133 final symbols; 2,434,664 price rows | Reported by the supplied audit; the full price panel is not attached, so I cannot independently rerun these checks here. |
| 1,216,750 completed returns | Both yearly and ticker summaries reproduce this total. The reported zero mismatches verify internal arithmetic, not independent market-price accuracy. |
| 117 months with 500 members each | Reproduced from `months.csv`: April 2017 through December 2026. Price/context history begins January 2017; eligible monthly signals do not begin then. |
| Zero price duplicates; complete SPY/VIX alignment | Reported in the audit. The full price/context files are needed to independently reproduce these checks. |
| Missing targets | Summaries reproduce 5,000 pending, 667 unresolved exits, 80 missing entries, and 62 interior gaps: 1,222,559 signal rows overall. |
| Identity/instrument concerns | Reproduced 63 flagged symbols affecting 44,945 completed labels, about 3.69% of completed labels. Flags overlap: 28 identity checks, 46 long breaks, nine instrument candidates. |

The last observed market date is **December 24, 2026**, despite the requested download end of December 25. Do not interpret that alone as a missing trading session.

Additional audit findings: 24,142 zero-volume price rows, including 217 marked in-universe; 13 member-months with no positive-volume bars; 34 extra VIX dates outside the 2,509 SPY sessions. These require explicit handling rather than silent filling.

## Comparison with the current architecture

### Two different prediction questions

The current scorer uses the prediction-session close as its entry anchor and the close ten subsequent sessions later as its exit. It stores returns in percentage points. Its classification can be positive when final return exceeds 2 percentage points **or** interim maximum gain reaches 3 percentage points; it is not simply a prediction of profitable final proceeds. The trainer maps positive to 1 and negative/flat to 0. An older historical labeling helper also checks target/stop flags.

The supplied historical target is:

```text
signal after session D
entry = next session's open, scaled by entry-day adj_close / close
exit = adjusted close on the tenth held session
return_10d = exit / adjusted_entry - 1
```

Entry day is held session one. A return of `0.05` means 5%, whereas the existing representation would store `5.0`.

**Multiplying by 100 fixes units only. It does not make these targets equivalent.** Historical labels must never be placed into existing outcome fields or used to claim direct improvement over the old classifier.

### Features and validation

The existing trainer expects price/technical inputs plus news, analyst, company, sector, and rule-derived descriptors. The historical package does not provide those non-price inputs. Use a new, smaller price-and-regime feature contract; do not fill missing news/analyst history with zero or current information.

The current trainer already separates chronological training, model selection, calibration, and test regions, uses shared walk-forward folds, and fits preprocessing on training data. Its purge uses fixed calendar-day gaps. The historical track needs exact `exit_date`-based purging at every boundary, with all symbols on a signal date kept together.

Its economic metrics currently subtract **0.15 percentage points** per trade. The equivalent fraction is **0.0015**, not 0.15. Its readiness EV threshold of **0.01 percentage points** would be **0.0001** as a fraction. These are unit conversions, not proposed new thresholds; any historical readiness policy needs its own explicit, reviewed units and appropriate benchmarks.

### Important isolation risk

The registry's `register_model` action retires older candidates by **algorithm**, without limiting retirement to model identity, dataset version, or target. Its previous-model lookup also lacks dataset/horizon filtering.

Therefore, different dataset versions or model names alone do **not** safely isolate a historical import. Keep Colab outputs outside this registry. Before any future import, scope replacement, previous-model selection, predictions, scoring, and performance views to the correct model track and target. Verify that existing candidate IDs/statuses remain unchanged. No fix or import is proposed for this review phase.

## Additional requirements before external fitting

### 1. Freeze a reproducible data contract

Provide the full price/label files, monthly membership, SPY/raw and adjusted SPY, VIX, assets, settings, and collection/audit scripts to the Colab workspace. Include checksums, extraction timestamp, adjustment settings, provider/feed, schemas, trading calendar, and deterministic selection/tie rules.

The attached samples cannot validate the full joins, feature construction, or adjustments. Keep raw files immutable and record every exclusion and transformation.

Use separately named versions for dataset, target, features, experiment, and evaluation policy. Suggested historical target identifier: `next_open_to_held_session_10_close_v1`; store `return_unit=fraction`. Existing versions remain untouched.

### 2. Resolve identity and trading eligibility enough for an honest experiment

Create dated security/issuer identity mappings and separate reused ticker histories before rolling calculations. A long gap is a review flag, not proof of ticker reuse. Reset windows across unverified identity changes; never concatenate unrelated issuers.

Review instrument types before universe ranking. Flagged candidates include DWT, FNGU, FXE, GLD, GLDM, PHYS, PSLV, QQQ, and UWT. Decide and document a common-stock policy, including ADRs and other share classes. The nine-name heuristic is not an exhaustive instrument certification.

Preserve all flagged records in the audit. For exploratory fitting, use verified eligible segments and disclose exclusions; run sensitivity comparisons where identity can be supported. Do not blanket-remove entire flagged companies and present the result as unbiased.

Treat zero-volume observations as unavailable execution evidence. Distinguish genuine non-trading sessions from provider gaps. Do not forward-fill executable entries/exits or let missing bars shorten the ten-session horizon.

### 3. Preserve unresolved outcomes and the survivorship warning

Exclude pending, unresolved-exit, missing-entry, and interior-gap targets from supervised fitting; retain their counts and exposure in every report. Recover terminal proceeds only with dated, supported merger, cancellation, bankruptcy, or other corporate-action evidence.

The 667 unresolved exits are about 0.055% of signal rows, but their concentration near disappearing securities matters more than the small aggregate percentage. Excluding them may remove precisely the losses or corporate events we need to measure. Show explicit sensitivity scenarios, not fabricated payouts or forced zero returns.

The audit cannot reproduce top-500 rankings against all excluded candidates because never-selected price histories are absent. Its membership arithmetic is not proof of a complete historical investable universe. Dated listings, historical identities, and missing/delisted coverage remain prerequisites to removing the point-in-time warning. Do not fix coverage by adding only famous failed stocks.

### 4. Verify adjustments and information availability

Confirm whether adjustments include splits, dividends, or both. Sample-check corporate actions and independently compare representative market prices where feasible. The scaled opening price is a research return convention, not a literal cash fill. Later portfolio accounting must use compatible share/action accounting and avoid counting dividends twice.

Use historical returns and consistent adjusted ratios rather than retrospectively adjusted absolute price levels as primary features. Validate split handling for OHLC and volume, especially dollar-volume ranks; never mix adjusted prices with incompatible volumes.

For a next-open entry, features may use only data actually available before that opening. Same-day stock/SPY/VIX closes require an after-close decision cutoff and an availability assumption; otherwise lag them. Calendar alignment alone does not prove timely availability. Do not backfill future VIX observations into missing earlier context.

Monthly membership must be selected from prior-month information and applied only in its effective month. The early window's minimum-40 versus full-63-session lookback needs a disclosed warm-up policy. Exclude future membership, coverage end dates, target status, review flags derived from later history, and exit information from predictors.

### 5. Freeze the modeling question and fair evaluation

Start with price/volume/volatility/momentum and SPY/VIX context. Calculate rolling features from past observations within verified security segments, even before a symbol enters a particular monthly universe. At prediction time use only that month's membership, not all symbols ever selected.

Recommended primary experiment: rank expected ten-held-session net returns. If probability models are included, define a separate binary target such as positive return after the fixed cost assumption. This does not reuse the old interim-gain classification. Freeze costs, targets, thresholds, and feature definitions before test access.

Use expanding walk-forward development folds, a distinct calibration period for probability models, and a final locked chronological test. A reasonable proposed split is development through 2023, calibration in 2024, and held-out 2025–2026, subject to sufficient eligible rows. Purge earlier rows with exits on or after the next region's first signal, and apply a documented embargo. Fit all scaling, imputing, feature selection, and tuning only inside the appropriate training fold.

Report ROC/PR-AUC for classifiers, calibration/Brier scores, daily top-k return quality, turnover, costs, drawdowns, and year/regime breakdowns. Overlapping ten-session labels and same-date stocks are correlated: 1.2 million rows are not 1.2 million independent trades. Use time-block uncertainty estimates, with blocks covering at least the horizon, and a non-overlapping robustness check.

Compare against simple price/momentum and investable SPY/cash baselines under identical target, universe, dates, costs, and funding rules. The legacy news/rule baseline cannot be recreated faithfully from these files; a substitute must be labeled honestly, not recorded as a successful legacy-baseline comparison.

### 6. Keep the first Colab run affordable and reproducible

Begin with data validation and a bounded chronological smoke test, then regularized linear models and a small LightGBM experiment. Expand to other algorithms only after this pipeline passes and demonstrates useful out-of-sample evidence; do not immediately run all ten families with large searches.

Use compact columnar working files, explicit data types, bounded workers, checkpoints, fixed seeds, and pinned versions. Keep all years/regimes represented; do not select only convenient or profitable months. Do not use test results to repeatedly select models.

Return the executed notebook/script, data and feature manifests, exclusions, split dates, predictions for held-out rows, metrics by year/regime, cost sensitivity, fitted preprocessing/calibrator, and artifact checksums. Do not include credentials. Treat executable model artifacts as untrusted until their provenance is reviewed; loading an arbitrary pickle is not an acceptable import check.

## Readiness and later paper trading

The current foundation policy requires at least three usable walk-forward folds, ROC-AUC at least 0.55 in walk-forward and held-out tests, independent calibration, held-out calibration error at most 0.10, economic return above its threshold and rule baseline, and a verified point-in-time universe. The current trainer explicitly carries the survivorship warning. None of these checks is waived by dataset size or the external audit.

Offline research can proceed after the fitting prerequisites are documented even while coverage remains imperfect; promotion remains blocked and limitations must stay visible. We do not need every algorithm to pass, and additional data cannot guarantee any algorithm will pass.

A later funded portfolio replay must separately enforce cash conservation, actual execution costs, existing ARM holdings with zero added cash, no same-day buy/sell, and no repeated reuse of the same proceeds across overlapping trades. Ten-session return labels alone cannot prove stop-loss/target behavior or intraday fill order. Daily bars require an explicit conservative ambiguity policy; gaps cannot be filled at an unreachable stop price.

## Next handoff

The next deliverable should be a **Colab data-preparation and evaluation specification**, not a live model import. First obtain the full files and collection/adjustment scripts; settle identity, eligibility, availability, target, and split contracts; then build and validate the external experiment when code changes are authorized.
