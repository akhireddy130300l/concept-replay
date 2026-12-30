-- Install inert. A separate operator step registers the clock after verification.
create schema if not exists bucks_watch_private;
revoke all on schema bucks_watch_private from public, anon, authenticated;
create table bucks_watch_private.checks (
  slot_key text primary key,
  claimed_at timestamptz,
  last_checked timestamptz not null default now(),
  status text not null,
  dispatch_result text
);
alter table bucks_watch_private.checks enable row level security;
revoke all on bucks_watch_private.checks from public, anon, authenticated;

create function public.bucks_watch_record(slot text, outcome text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if length(slot)>100 or length(outcome)>64 then raise exception 'Invalid input'; end if;
  if outcome='claimed' then
    insert into bucks_watch_private.checks as c(slot_key,claimed_at,status)
      values(slot,now(),outcome)
      on conflict(slot_key) do update set claimed_at=now(),last_checked=now(),status=excluded.status
      where c.claimed_at is null;
    return found;
  end if;
  insert into bucks_watch_private.checks as c(slot_key,status) values(slot,outcome)
    on conflict(slot_key) do update set status=excluded.status,last_checked=now(),
      dispatch_result=case when excluded.status in ('requested','dispatch-uncertain','dispatch-rejected')
      then excluded.status else c.dispatch_result end;
  return true;
end;
$$;
revoke all on function public.bucks_watch_record(text,text) from public, anon, authenticated;
grant execute on function public.bucks_watch_record(text,text) to service_role;

-- One clock, New York local time even across DST. A second check five minutes
-- later verifies progress. No network call outside these specific slots.
create function bucks_watch_private.tick()
returns void language plpgsql security invoker set search_path = '' as $$
declare
  local_time timestamp := now() at time zone 'America/New_York';
  base_url text;
  watch_secret text;
begin
  if extract(isodow from local_time)>5 or to_char(local_time,'HH24:MI') not in
    ('09:53','09:58','10:32','10:37','11:32','11:37','12:32','12:37',
     '13:32','13:37','14:32','14:37','15:32','15:37','16:22','16:27','16:46','16:51')
    then return; end if;
  select decrypted_secret into strict base_url from vault.decrypted_secrets where name='bucks_watch_url';
  select decrypted_secret into strict watch_secret from vault.decrypted_secrets where name='bucks_watch_secret';
  if base_url is null or base_url !~ '^https://[a-z0-9]+[.]supabase[.]co$'
    or watch_secret is null or length(watch_secret)<32 then raise exception 'Invalid watchdog configuration'; end if;
  perform net.http_post(url:=base_url||'/functions/v1/bucks-watchdog',
    headers:=jsonb_build_object('Content-Type','application/json','x-bucks-watch',watch_secret),
    body:='{}'::jsonb,timeout_milliseconds:=55000);
end;
$$;
revoke all on function bucks_watch_private.tick() from public,anon,authenticated;
