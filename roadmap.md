
- [x] Design nine-hourly-email English practice with spaced recall, natural pronunciation, and spontaneous speaking; preserve unrelated features
- [x] Verify all nine slots sent today, including 5 PM; preserve Eastern-time schedule gates
- [x] Move first English email to 9:10 AM Eastern; others stay on the hour
- [x] Active-recall emails: situation prompt first, answer revealed below
- [x] Cut new items to 2–3 chunks/day; other hours review/transfer them
- [x] No penalty for missed emails (each email self-contained)
- [x] 9:10 AM Morning Recall Challenge using yesterday's key phrase
- [x] Finish, test, and deploy the hourly learning plan and distinct-phrase recap; nine tests passed and live recall preview returned successfully
- [x] Add owner-scoped automation status and rate-limited stock/English test sends
- [x] Add shadow model confidence tiers and validated fresh, liquid prices
- [x] Harden delivery idempotency and extend private learning links to seven days
- [x] Run regression tests, deploy changed functions, and verify dashboard controls signed in; 53 frontend/helper, 47 training, and one backend test passed; both test deliveries accepted without schedule changes
- [x] Shift all nine English emails and recap to the evening timetable, retain catch-up and deduplication, test Eastern-day rollover, deploy and verify schedules; 82 tests passed. Next scheduled inbox delivery has not yet been observed.
- [ ] Add read-only model trade inspector with paginated pending/scored picks and stored market outcomes
- [ ] Add latest-snapshot independent-model consensus picks; test, deploy and verify phone/desktop
- [ ] Shorten English emails with existing audio; test, preview, deploy and verify a test delivery
- [ ] Partner-money accountability and practice panel — blocked pending a service explicitly approving commitment-related personal transfers; Stripe's policy prohibits peer-to-peer transfers
- [x] Add secure latest-delivered English phrase endpoint without generation or delivery writes; deployed, rejects missing/invalid sessions and accounts without feature access
- [x] Add silent-first missing-word practice, optional dictation/audio, and honest iPhone setup instructions
- [x] Test recall rules, deploy endpoint, verify desktop/mobile and protected access; 21 tests passed, browser sample-data recall/voice fallback verified
- [x] Replace Quick English typing/dictation with exact phonetic-piece unscrambling and correct-only UnlockInstagram launch; 101 tests passed, and signed-in sample-data desktop/mobile checks confirmed wrong-answer lockout and correct-only launch
- [ ] Verify real recipient phrase/audio and iPhone Instagram automation, including the timestamp write — waits for owner sign-in and physical iPhone check; no preview owner session is available
- [x] Speed up repeat Quick English visits with account-scoped disposable caching and background new-word checks; 109 tests passed and temporary-account sample-data browser checks covered cached loading, new words, phone layout, network errors, and access protection
- [x] Fix swing training snapshot/status gate, accelerate scoring safely, clear available backlog, and verify live results; 113 app tests and 54 training tests passed, all ten current models have scored outcomes, hourly scoring is active, and three old stock/date groups remain pending because their historical outcomes are unavailable

## Security first, then master build order
- [x] Secure email quiz capabilities and atomic rewards; prevent direct reward manipulation while preserving topic streaks; actual database and browser checks passed
- [x] Restrict model/research reads to enabled accounts; prevent cross-owner opportunity joins; disabled access and ownership checks verified
- [x] Escape Start Today confirmation content; block new links for deleted recordings and use access-checked new learning email links; legacy storage links expire naturally
- [x] Constrain speaking requests; verify speaking completion on the server; deliver presets only after sign-in; update vulnerable production dependencies; zero advisories remain
- [x] Deploy and exercise security changes; 131 tests, all changed server type checks, and seven temporary-account browser checks passed; basic scan clean; 34 deep-scan findings resolved; independent review skipped on Free workspace
- [ ] Master phase 0: replace all remaining Lovable AI Gateway calls with direct Gemini and restore resilient Start Today emails
- [ ] Master phase 1: verify shared training data, duplicates, snapshots, market regimes, and exact ten-session prices
- [ ] Master phase 2: audit scanner rejection/news rules without weakening safety to force picks
- [ ] Master phase 3: align model evaluation, stock emails, and research portal; demonstrate reliable out-of-sample results before paper trading
- [ ] Paper trading: wait for verified foundations; start with supplied holdings only and no same-day buy/sell

## Before paper trading: option 1 verification
- [x] Exercise the real Start Today sender: three ideas for December 26 were accepted by Resend and marked sent; remove the temporary check and preserve the normal daily schedule
- [x] Fill available historical market context: all 3,819 active examples have context IDs and labels; new benchmark labels use only prior completed SPY/VIX sessions, with explicit source metadata
- [x] Save fresh live evaluations for all ten candidate models and refresh 5,730 predictions; unchanged datasets skip refitting while refreshing all ten models
- [x] Keep future scanner context recording bounded and honest: reuse same-date context, fetch two benchmarks when needed, and leave unavailable evidence unknown
- [ ] Confirm the Start Today email appears in the recipient's inbox; provider acceptance is confirmed, but the available Resend credential cannot read delivery events
- [ ] Model reliability remains a blocker: none of the ten candidates passes foundation checks; independent calibration data and verified historical stock-universe membership remain insufficient, and a consistent unseen-data trading edge is not demonstrated

- [ ] Two legacy learning-audio warnings remain until previously issued seven-day storage links expire; revoking them immediately would require a separately approved storage change. New email links recheck entitlement at playback.
- [ ] Real inbox delivery and physical audio playback remain unverified; require an actual recipient check. Older unsigned quiz links are intentionally disabled; use new reminder emails.

## Stock research search repair
- [x] Reproduce the P search failure; recover Gemini provider errors with clearly labelled Finnhub facts or previously saved insights, preserve account protection, deploy, and verify P/AAPL plus phone layout as a temporary test user
- [x] Restore Gemini stock-news synthesis using recent Finnhub headlines/summary evidence without Google Search; live ARM synthesis succeeded, with provider-facts fallback retained

## Split Gemini routing
- [x] Centralize search/text routing, update all text callers, preserve speech models and safe fallbacks
- [x] Test routing and deploy all fourteen affected functions; 155 regression tests passed; live standard-text request returned 200
- [ ] Restore live Google grounding: configured key currently receives 404 for gemini-2.5-flash-lite; requires Google model access

## Finnhub-powered Stock Research Portal
- [x] Supply validated recent Finnhub headlines and summaries to Gemini 3.5 Flash-Lite without Google Search; preserve exact source links, account protection, provider facts fallback, and skip old-method caches
- [x] Deploy and verify synthesis, fallback, source validation and portal display; 160 tests passed, live ARM helper synthesis passed, desktop/phone display used the live-generated report as an intercepted response, and deployed signed-out access returned 401; scanner, emails and ML news inputs unchanged
- [ ] Confirm stock search in the owner account; no owner preview session was available for a fully authenticated end-to-end check

## Bucks approved implementation
- [x] Build isolated owner-scoped registry, immutable receipts, market evidence, virtual ledger and ten-session grading
- [x] Build eleven-strategy unattended runner, feature/calibration contracts, private artifacts and setup instructions; 15 inference/config files match hashes, all eleven load under Python 3.12.16
- [x] Build glossy primary gauge, attribution, comparisons, uncertainty and achievement reports
- [x] Test/deploy Bucks and verify isolation, authorization, desktop and mobile; 190 app/database/helper tests, 7 Python contract tests, 7 browser checks and 5 deployed API checks passed
- [ ] Activate owner’s private runner and seed portfolio — waits for original SwingResults.zip, SIP credentials and private GitHub workflow setup
- [x] Verify reduced inspection archive against original member hashes; support original 52 MB private upload with 64 MB cap; generated 52 MiB TUS upload passed

- [ ] Verify original collection candidate/instrument rules, SIP/corporate-action data, and independent feature parity with real data — waits for original archive/data access and first private workflow dry run

## Bucks pre-activation audit fixes
- [x] Correct settlement/reinvestment and buy-and-hold SPY; five funded cycles conserve cash with fees and meaningful reinvestment
- [x] Install 7,359 original candidates including NA, isolate invalid symbols and enforce independent inference/data coverage
- [x] Bound missing-outcome reconciliation, preserve classifications and persist private automation failures
- [x] Deploy and verify scoped authentication; 201 app/database tests, 12 Python tests, 9 API checks and 3 browser checks passed; actual estimator pipeline used synthetic data, not live SIP

## Three targeted Bucks corrections
- [ ] Separate future dividends from sale-settlement allocation blockers; focused regression
- [ ] Exclude SPY before top-500 stock ranking, preserve all candidates/context
- [ ] Add pinned trusted numerical reference verification; real parity waits for independent fixtures
