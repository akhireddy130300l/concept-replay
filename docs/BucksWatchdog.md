# Bucks backup scheduler

This adds a secondary clock for missed virtual research starts. The original GitHub schedules remain primary. It has no brokerage client, portfolio write path, AI calls or user-facing endpoint for selecting a run.

## Deploy in stages

1. Merge the reviewed branch into Concept Replay. Confirm the production project, migration ordering, pg_cron, pg_net and Vault availability. Use the Supabase deployment path in Lovable. Apply only the watchdog migration and deploy bucks-watchdog with its checked-in config. The gateway JWT check is disabled only for this endpoint because it verifies a separate high-entropy secret on every POST. Reject unauthenticated requests with 403. Keep the clock unscheduled until configured.
2. Supply secrets via secure forms only. Never paste values in chat, logs, SQL history or git. Set Edge Function secrets BUCKS_WATCH_REPO to the exact owner/repository of the existing private runner, BUCKS_WATCH_EXPERIMENT to the active experiment UUID, BUCKS_RUNNER_TOKEN to the matching existing scoped token, BUCKS_WATCH_SECRET to a fresh random 32-byte or longer secret encoded as hex, and BUCKS_WATCH_MODE to observe. Use platform SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY. Never overwrite a shared secret for another experiment.
3. Set BUCKS_WATCH_GITHUB_TOKEN to an expiring fine-grained token restricted to that one private repository with Actions read/write, Contents read, Variables read and required metadata read only. No code or administration write access. Keep this credential server-side. GitHub Actions write is broader than dispatch, so restrict access to the function's secrets and rotate before expiry.
4. Via Vault create bucks_watch_secret matching BUCKS_WATCH_SECRET and bucks_watch_url equal to this project's https Supabase origin without a trailing slash. Check that pg_net queue access is restricted to trusted operators. Do not expose the private schema in PostgREST.
5. Verify the GitHub switches and workflow file hashes against policy.ts on main. Check the existing bucks-control artifact endpoint works with the scoped token and verify the portfolio and swing session dates. Do not reset any sessions. Run the local suite with Node 22.18+ using node --experimental-strip-types --test tests/bucks-watchdog.test.mjs.
6. Under the trusted database operator role, confirm no competing Bucks backup exists. Register one named UTC cron job only once. The SQL function checks New York time before making any HTTP calls.

~~~sql
select cron.schedule('bucks-watch-v1','22,27,32,37,46,51,53,58 13-21 * * 1-5',
  'select bucks_watch_private.tick()');
~~~

7. In observe mode verify a scheduled invocation via cron.job_run_details, pg_net response status and the private audit below. A successful cron enqueue does not prove delivery. Verify observe mode produces no GitHub dispatch. Check that a fixed-time unauthenticated request fails. Test duplicate claims inside a rolled-back transaction with a synthetic slot. After verifying all checks and owner approval set BUCKS_WATCH_MODE to enabled. No forced live test, historical backfill or change to the GitHub budget.

~~~sql
select slot_key, claimed_at, last_checked, status, dispatch_result
from bucks_watch_private.checks order by last_checked desc limit 20;
~~~

## Recovery boundaries

At 09:53, 10:32 through 15:32 hourly, 16:22 and 16:46 Eastern, check the latest eligible slot. Recheck five minutes later. The shared calendar gates holidays, weekends and early closes. Review exceptional closures separately. A missed slot can be covered by a later replay. GitHub run metadata is read across commits on main over a 48-hour lookback. Incomplete history, disabled switches, unreviewed workflow revisions, pending work and ambiguous attempts block dispatch. Repository-level variables are assumed. Keep SELLER_SYMBOL unset or ARM. Update the two Git blob pins after reviewing any workflow change.

An intraday delivery check uses successful replay and publication steps plus a conservative lower bound on five-minute coverage, not direct dashboard contents. Evening checks use the active experiment's last_session and a successful swing publication step. Verify actual report dates in the dashboard before declaring recovery. A run request is only an acknowledgement. Check GitHub logs and dashboard for completion. Inspect partial evening outcomes manually, including primary-recorded-check-swing. No automatic rerun of failed jobs or replay of an accepted session.

The database atomically reserves each slot before dispatch. A second preflight reduces races with the GitHub clock. A late native GitHub run can still arrive after this check. Keep runner duplicate protections and avoid concurrent manual or external dispatchers. An uncertain POST consumes the claim. Never clear it to force a repeat. This clock cannot run while its own backend is unavailable. Use existing independent monitoring for failures and delivery verification. Logs and the audit table are local diagnostics only.

To stop recovery set BUCKS_WATCH_MODE to off and unschedule only this named job with select cron.unschedule('bucks-watch-v1');. Preserve audit records, original schedules and portfolio state.
