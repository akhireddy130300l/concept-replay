# Bucks verification evidence

## Verified in this implementation

- Reduced `BucksInspection.zip`: archive SHA256 `d628ebcf2981b1469e7073dc04a1f8e87e94960b057f788f362214ef341d2ed1`, 548,389 bytes. Its different ZIP hash is inspection-only.
- All 15 required inference/configuration member hashes match BucksHandoff.md: ten estimator files, scaler, manifest, feature order, calibration and dependency file.
- Python 3.12.16 with the handoff’s pinned dependencies installed; all 36 installed packages passed compatibility checks.
- Scaler expects 18 features. Five synthetic fixtures produced finite outputs for all ten estimators and the six-member Ensemble. This validates loading/inference, not market performance or independent historical readiness.
- Private bucket remains non-public with a 64 MB cap. A generated 52 MiB fixture completed chunked TUS upload in a temporary account; that generated file was removed. The original model archive was not uploaded or altered.
- Browser checks as a temporary enabled account exercised empty/unknown valuations, all 11 model cards, real experiment creation, blocked activation, rejection of the wrong archive, phone layout without overflow, absence of trades during setup, and signed-out protection.

## Still needs real setup evidence

The original pinned 52 MB SwingResults.zip must be uploaded through Bucks → Setup. Market-data entitlement/credentials, private GitHub workflow configuration, and an on-time complete dry run must be verified before owner activation and first seeding. No owner portfolio has been seeded, no live market-data simulation has been claimed, and no brokerage connection exists.

Regression suite: 190 app/helper/database tests and seven Python feature/archive-contract tests passed. Server contracts passed Deno checks. Database tests exercised owner isolation, hidden credential hashes, blocked browser writes, the corrected private upload path, stale-revision rejection, full transaction rollback and atomic registry repair. Review was not run because this workspace’s Free plan skips agent-initiated review.

Five deployed API checks passed as a temporary account: activation requires a full dry run, an eleven-model dry run preserves exact ARM equity without seeding, incomplete models are rejected, cross-experiment machine calls are rejected, and signed-out status is denied. Temporary verification flags and credentials were reset/revoked.

## December 27 pre-activation correction checks

This section supersedes the earlier single-output dry-run gate. Candidate-list checks confirm 7,359 unique strings including NA. Verification now checks meaningful universe, market and feature coverage and 95% inference independently for eleven strategies. Old setup flags without this new coverage result no longer permit activation.

Verification uses deterministic market fixtures, not actual SIP prices. Five funded-cycle regressions cover settlement, reinvestment, exact cash conservation, fees, residual rounding and duplicate prevention. SPY tests cover a single conversion, long-term holding, a split and a cash dividend. Database regressions cover durable private failures and bounded retry exhaustion. Live-data end-to-end execution still requires the original archive, real SIP entitlement and the configured private workflow.

Deployed checks used a temporary enabled test account, **not the owner's account**. The deployed gateway accepted a valid scoped non-JWT Bucks token; invalid, cross-experiment and revoked tokens were denied. A synthetic 500-stock eleven-strategy dry run qualified, a single-output-per-strategy run failed and cleared setup permission, owner activation remained blocked, and neither dry run persisted seeds or trades. Test flags were cleared and credentials revoked. Three desktop/phone browser checks confirmed private failure reports, coverage instructions and disabled activation.

The optional Python pipeline test verifies all 15 original member checksums and loads the actual ten estimators plus Ensemble against 500 synthetic stock histories. It uses a newly generated fixture ZIP hash and a mocked intake response; **this is not verification of the original 52 MB archive, real SIP ingestion or private GitHub scheduling**. The persisted lifecycle test separately exercises eleven daily model receipts, atomic ledger updates, five funded cycles and exact-session scoring in an isolated test database. These combined checks are not an end-to-end live-market claim.

Changed application files: `bucks_runner/candidates.csv`, `bucks_runner/market.py`, `bucks_runner/run.py`, `bucks_runner/tests/test_market.py`, `bucks_runner/tests/test_pipeline.py`, `supabase/functions/_shared/bucks/auth.ts`, `supabase/functions/_shared/bucks/engine.ts`, `supabase/functions/_shared/bucks/coverage.ts`, `supabase/functions/bucks-control/index.ts`, `supabase/functions/bucks-prediction-intake/index.ts`, `src/pages/Bucks.tsx`, `src/lib/__tests__/bucks.test.ts`, `src/lib/__tests__/bucksCoverage.test.ts`, `src/lib/__tests__/bucksDatabase.test.ts`, `docs/sql/bucks-reconciliation.sql`, `docs/BucksSetup.md`, `docs/BucksVerification.md`, and `roadmap.md`. Platform-generated migration `drizzle/migrations/0022_bucks_bounded_reconciliation_reports.sql`, its journal/snapshot, and `src/integrations/supabase/types.ts` reflect the new schema. No legacy model file or promotion gate was modified.

Final correction results: 201 Vitest app/helper/database tests passed, 12 Python tests passed with actual pinned estimators and synthetic histories, both server functions passed Deno checks and deployed, nine API checks and three browser checks passed. Latest platform build entry is clean. Independent agent review was skipped by the Free workspace.
