-- ============================================================
-- Error log: problems real visitors hit, for the admin to fix.
-- ============================================================
-- Run in the Supabase SQL Editor. Additive and idempotent.
--
-- One row per distinct problem (its "fingerprint"), with how often it
-- happened, where, and when it was first/last seen. Only the server writes
-- it (service key) through log_error(); nobody else can read or write it.

create table if not exists public.error_log (
  id          uuid primary key default gen_random_uuid(),
  fingerprint text not null unique check (char_length(fingerprint) <= 80),
  source      text not null check (source in ('server', 'browser')),
  kind        text check (char_length(kind) <= 40),
  message     text not null check (char_length(message) <= 500),
  stack       text check (char_length(stack) <= 4000),
  path        text check (char_length(path) <= 300),
  route       text check (char_length(route) <= 200),
  digest      text check (char_length(digest) <= 100),
  user_agent  text check (char_length(user_agent) <= 300),
  user_id     uuid,
  count       integer not null default 1,
  first_seen  timestamptz not null default now(),
  last_seen   timestamptz not null default now(),
  notified_at timestamptz,
  resolved_at timestamptz
);
create index if not exists error_log_open_idx on public.error_log (resolved_at, last_seen desc);

alter table public.error_log enable row level security;
-- No policies: unreadable and unwritable through the public API.

/**
 * Records one occurrence and says whether to alert the admin's phone:
 * a new problem, one that came back after being marked fixed, or a repeat
 * at most every 6 hours — and never more than 10 alerts an hour in total.
 */
create or replace function public.log_error(
  p_fingerprint text, p_source text, p_kind text, p_message text, p_stack text,
  p_path text, p_route text, p_digest text, p_user_agent text, p_user_id uuid
) returns boolean
language plpgsql security definer set search_path = public as $$
declare
  r error_log%rowtype;
  notify boolean := false;
  recent integer;
begin
  select * into r from error_log where fingerprint = p_fingerprint for update;
  if not found then
    begin
      insert into error_log (fingerprint, source, kind, message, stack, path, route, digest, user_agent, user_id)
      values (p_fingerprint, p_source, p_kind, left(p_message, 500), left(p_stack, 4000), left(p_path, 300),
              left(p_route, 200), left(p_digest, 100), left(p_user_agent, 300), p_user_id);
      notify := true;
    exception when unique_violation then
      -- Same problem reported at the same moment by another request.
      update error_log set count = count + 1, last_seen = now() where fingerprint = p_fingerprint;
      return false;
    end;
  else
    notify := r.resolved_at is not null or r.notified_at is null or r.notified_at < now() - interval '6 hours';
    update error_log
       set count = count + 1,
           last_seen = now(),
           resolved_at = null,
           path = coalesce(left(p_path, 300), path),
           route = coalesce(left(p_route, 200), route),
           stack = coalesce(left(p_stack, 4000), stack),
           digest = coalesce(left(p_digest, 100), digest),
           user_agent = coalesce(left(p_user_agent, 300), user_agent),
           user_id = coalesce(p_user_id, user_id)
     where id = r.id;
  end if;

  if notify then
    select count(*) into recent from error_log where notified_at > now() - interval '1 hour';
    if recent >= 10 then
      notify := false;
    else
      update error_log set notified_at = now() where fingerprint = p_fingerprint;
    end if;
  end if;
  return notify;
end $$;

revoke all on function public.log_error(text, text, text, text, text, text, text, text, text, uuid) from public, anon, authenticated;
grant execute on function public.log_error(text, text, text, text, text, text, text, text, text, uuid) to service_role;
