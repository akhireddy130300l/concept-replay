# Bucks verification evidence

## Verified in this implementation

- Reduced `BucksInspection.zip`: archive SHA256 `d628ebcf2981b1469e7073dc04a1f8e87e94960b057f788f362214ef341d2ed1`, 548,389 bytes. Its different ZIP hash is inspection-only.
- All 15 required inference/configuration member hashes match BucksHandoff.md: ten estimator files, scaler, manifest, feature order, calibration and dependency file.
- Python 3.12.16 with the handoff’s pinned dependencies installed; all 36 installed packages passed compatibility checks.
- Scaler expects 18 features. Five synthetic fixtures produced finite outputs for all ten estimators and the six-member Ensemble. This validates loading/inference, not market performance or independent historical readiness.
- Private bucket remains non-public with a 64 MB cap. A generated 52 MiB fixture completed chunked TUS upload in a temporary account; that generated file was removed. The original model archive was not uploaded or altered.
- Browser checks as a temporary enabled account exercised empty/unknown valuations, all 11 model cards, real experiment creation, blocked activation, rejection of the wrong archive, phone layout without overflow, absence of trades during setup, and signed-out protection.

## Still needs real setup evidence

The original pinned 52 MB SwingResults.zip must be uploaded through Bucks → Setup. Original candidate-security list, market-data entitlement/credentials, private GitHub workflow configuration, and an on-time complete dry run must be verified before owner activation and first seeding. No owner portfolio has been seeded, no live market-data simulation has been claimed, and no brokerage connection exists.

Regression suite: 190 app/helper/database tests and seven Python feature/archive-contract tests passed. Server contracts passed Deno checks. Database tests exercised owner isolation, hidden credential hashes, blocked browser writes, the corrected private upload path, stale-revision rejection, full transaction rollback and atomic registry repair. Review was not run because this workspace’s Free plan skips agent-initiated review.

Five deployed API checks passed as a temporary account: activation requires a full dry run, an eleven-model dry run preserves exact ARM equity without seeding, incomplete models are rejected, cross-experiment machine calls are rejected, and signed-out status is denied. Temporary verification flags and credentials were reset/revoked.
