# Architecture rules
- Direct Gemini text and Google Search calls share purpose-based model routing under functions/_shared; keep speech models separate so text migrations cannot break audio.
- Quick English caches only disposable, validated phrase text per signed-in account for a bounded lifetime; revalidate on reopening/focus, clear on sign-out or denied access, and never persist signed audio links or solved state, so Cloud remains authoritative.
- Quick English scopes its system-color preference to AppShell, including native controls, so other routes retain their own appearance.
- Hourly word email speech requests isolate the complete spoken example sentence from delivery instructions in a local helper, so definitions and pronunciation hints never become spoken source material.
- Hourly word recordings are private, generated once per email row, and shared by signed links rather than public bucket URLs to comply with workspace storage policy.
- English email slots and review selection live in a pure local learning-plan helper; reviews reference original new-phrase rows so practice never counts as newly introduced vocabulary.
- English hourly sends use a day-scoped service-role run lock and provider idempotency key to serialize phrase budgeting and prevent duplicate delivery.
- Cross-function English practice helpers live under functions/_shared so each deployment includes its dependencies.
- English delivery and recap use a shared Eastern calendar clock and schedule bounds so UTC-midnight callbacks retain the correct learning day; skip days already served under the legacy timetable during migration.
- Automation controls validate the caller in a dedicated function and claim a server-side per-user cooldown before invoking test deliveries; tests never advance learning or stock schedules.
- Stock test reports use preview mode, which skips swing-run persistence and training/outcome writes so testing cannot replace live picks or affect training.
- Shadow model display candidates require fresh dated market snapshots and minimum price/liquidity checks; display filtering must not change rule-based stock selection or trade levels.
- Model performance reads predictions only for displayed active versions and paginates with stable ID ordering, so Data API row caps and retired models cannot truncate dashboard counts.
- Model trade detail and consensus are authenticated, feature-access-gated read-only automation actions; consensus counts distinct algorithms excluding ensembles, and trade prices/progress use stored outcome evidence rather than invented market data.
- Hourly English email layout lives in a pure local template helper, with generation word budgets that never truncate saved sentences, so compact emails remain previewable and audio matches the full example.
- Quick English reuses delivered phrase rows behind authenticated feature access, signs existing audio only, and never writes learning/delivery state; the silent-first page checks exact saved pronunciation-piece order and launches the user's unlock Shortcut only after a correct answer, without app-lock, pronunciation-quality, or timestamp-write claims.

- Swing scoring groups identical stock/date outcomes across versions with bounded market requests and writes; training snapshots live in model metrics and use completed-job fallback so unchanged datasets do not continuously retire candidates.
- Email quiz links are encrypted purpose-scoped capabilities; only the service-only atomic recorder awards quiz rewards, and topic insertion awards topic streaks, so browser writes cannot forge progress.
- New learning-email media links check recipient entitlement at playback rather than exposing long-lived storage URLs; signed links issued before this design expire naturally.
- Frontend routing remains BrowserRouter with React Router's patched major version, and validation uses Zod's patched major version; preserve the existing route and form behavior.

- Stock Research Portal feeds dated Finnhub headlines/summaries to standard Gemini text and preserves provider identity, quotes and exact source links; method-tag cached reports to avoid reusing incompatible Google-grounded payloads.
- Bucks is isolated under bucks_runner and functions/bucks-* with a service-only atomic persistence path; external Python inference never writes legacy models, and server-side simulation alone controls virtual cash, fills, attribution, and achievements.
