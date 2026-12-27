# Bucks private automatic research setup

Bucks never connects to a brokerage, uses real money, promotes a model, or changes your existing holdings. The app holds virtual cash and shares; the external runner only reads market data and sends prospective forecasts/evidence.

## One-time setup

1. Sign in with your enabled stock-research account. Open **Bucks → Setup → Create Bucks experiment**. No cash/shares are seeded yet.
2. Choose **Private model archive** and upload the unchanged original `SwingResults.zip`. It is stored in the private `bucks-artifacts` bucket, scoped to your account/experiment. The browser checks the archive fingerprint; the external runner checks the archive and every required member. Do not publish it, put it in Git, or paste credentials into chat. The private uploader supports the original 52 MB ZIP with chunked retries and a 64 MB limit. Reduced inspection ZIPs do not replace the pinned original for activation.
3. Use a **private** GitHub repository containing the supplied `bucks_runner` package and `.github/workflows/bucks-forward.yml`. No executable models belong in the repository. Authorize this private runner to download your archive. A public repository is intentionally refused.
4. If the original archive has no `assets.csv` or `coverage.csv`, provide the original collection’s candidate-security list as `bucks_runner/candidates.csv` (`symbol` or `ticker` column). Do not substitute only surviving training tickers. Candidate/instrument eligibility and original collection tie rules still require review; prospective ranking is explicitly dollar volume descending/ticker ascending. No daily Colab operation is required.
5. In the app generate a scoped runner credential. Copy **BUCKS_RUNNER_TOKEN** and **BUCKS_FUNCTIONS_URL** into GitHub repository → Settings → Secrets and variables → Actions → Secrets. The app shows the credential only once and stores its hash. Generating another revokes the old one; expiry is one year. Never use an existing ML credential or a service-role key.
6. Supply **ALPACA_DATA_KEY** and **ALPACA_DATA_SECRET** as private GitHub Actions secrets. These must already authorize consolidated SIP historical data. Only `data.alpaca.markets` read endpoints are called; no order/account/brokerage endpoint exists. Cboe provides the VIX CSV. SIP entitlement and GitHub private-runner capacity are not verified yet; do not purchase infrastructure or silently use IEX instead.
7. Add Actions repository variable **BUCKS_ENABLED=true**, then manually run **Bucks private forward research** with **dry_run=true**. The archive/scaler/model schemas and pinned dependencies must load successfully. Inspect model output coverage, feature/calendar parity and returned dry-run results. Nothing is seeded or traded during dry runs. GitHub scheduling/quotas are not a guarantee of punctual runs.
8. Return to the app, verify setup and choose **Enable virtual simulation** only after a successful on-time dry run. Scheduled runs occur at 22:41 UTC each weekday (17:41 New York winter / 18:41 summer), checking the actual completed exchange session. A first successful live research update seeds exactly 1.718558 virtual ARM shares at its validated closing price and zero cash. No real order is placed.
9. Check **Activity → Prediction receipts** and **Overview** after the first automatic run. Missed forecasts remain missing. If anything fails, the workflow must show a failure rather than invented results.

## Endpoint contract

The copied `BUCKS_FUNCTIONS_URL` is the private app’s function base, not a brokerage URL. Calls use HTTPS and the scoped runner token. Never expose it in frontend storage or command output.

- POST `/bucks-control` with `{"action":"artifact"}` returns short-lived archive access, experiment configuration and contract.
- POST `/bucks-control` with verified archive/member digests confirms runner configuration. The supplied runner makes this request; owner activation is separate.
- POST `/bucks-prediction-intake` receives the complete bundle below. The runner supplies actual values, not sample predictions:

```json
{
  "experiment_id": "the-private-experiment-uuid",
  "model_version": "all_models_v1:9ddf94ba39e0",
  "batch_id": "64-character-sha256",
  "archive_sha256": "9ddf94ba39e0d75704b7e93a7eca414ddf695a0615af60e015bc8169995f8c19",
  "signal_session": "YYYY-MM-DD",
  "availability_cutoff": "UTC-after-close-timestamp",
  "feature_digest": "64-character-sha256",
  "universe_digest": "64-character-sha256",
  "expected_count": 500,
  "models": {
    "all-eleven-exact-model-IDs": [
      {"ticker": "AAPL", "output_type": "probability_net_positive", "value": null, "failure": "example-only-no-real-output"}
    ]
  },
  "momentum": [],
  "evidence": [],
  "dry_run": true
}
```

This illustrates field names, **not a valid runnable batch**. `bucks_runner.run` generates a complete request including 11 models, all universe rows or explicit failures, raw/adjusted market evidence and corporate actions. Ridge uses `expected_net_fraction`; every other strategy uses `probability_net_positive`. Real response includes receipt ID, acceptance, server timestamp, counts and revision. Deadline is 15 minutes before the next regular open. Identical request retries are idempotent; conflicts cannot replace a committed session.

## Financial policy

- The primary account divides the original ARM shares across 11 equal fractional strategies once. Comparisons never count in primary equity.
- Each allocation first precommits its ARM sale. Observed proceeds, less 0.075% friction, are available next session. Top-three slots share settled cash including entry friction. No borrowing or deposits.
- Entry next open, exit tenth held-session close; entry is session one. No same-day lot round trips or same-symbol opposite trades anywhere in the primary. Scheduled exits take priority; conflicting entries leave idle cash.
- Virtual fills use raw prices and explicit actions; labels use comparable adjusted entry/exit prices and fractional returns. Unknown values stay unknown. Corporate-action delivery can be delayed; unsupported actions block valuation/execution rather than inventing payouts.
- Level 1 is 1,000 Bucks, Level 2 is 2,500. Verified complete closes unlock dated reports, never bonus cash or larger risk. Historical classifier AUC remains below the 0.55 gate; this is research, not certified trading readiness.

## Recovery and stopping

Manual **dry_run=true** exercises the pipeline without persistence. Running a committed session again skips execution. Network retries reuse the same payload; concurrent updates are atomically rejected. No missed forecast may be recreated later as forward evidence.

To stop automatic runs, set **BUCKS_ENABLED=false** in GitHub and pause the simulation in the app. Pausing stops updates and can miss scheduled exits; the app reports these when resumed. Regenerate the scoped token to revoke a lost credential. Do not reset/erase the experiment to hide losses. Existing models and schedules remain independent.

## Verification still required

Original archive/schema and estimator compatibility, independent inference fixtures, candidate/instrument identity, SIP entitlement, corporate-action examples, GitHub capacity/configuration, and owner’s first automatic receipt need real setup evidence. The reduced inspection package matches every required member checksum; Python 3.12.16 dependency checks and synthetic inference from all eleven strategies passed. The original archive and market-data secrets have not been supplied for activation. Missing setup stays visible; no fabricated test success or market valuations.

Activation is blocked server-side until an on-time, complete dry run has succeeded with valid primary valuation and at least one valid output from each of all 11 strategies. Member verification alone cannot enable simulation.
