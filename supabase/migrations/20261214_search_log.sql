-- ============================================================
-- Search log: what people look for on renta.lk (Admin → Searches).
-- ============================================================
-- Run in the Supabase SQL Editor. Additive and idempotent.
--
-- Light and private by design: one row per search phrase per district per
-- day with a count — never who searched (no IP, no account, no device).
-- Phone numbers and emails are blanked before they get here. Rows older
-- than 6 months are cleared as new searches come in.

create table if not exists public.search_log (
  day       date not null,
  query     text not null check (char_length(query) between 2 and 80),
  district  text not null default '' check (char_length(district) <= 40),
  url       text check (char_length(url) <= 200),
  matched   boolean not null default false,  -- found a category / section
  results   integer,                         -- ads in it at the time (null: unknown)
  count     integer not null default 1,
  last_seen timestamptz not null default now(),
  primary key (day, query, district)
);
create index if not exists search_log_day_idx on public.search_log (day desc);

alter table public.search_log enable row level security;
-- No policies: only the server (service key) reads or writes it.

create or replace function public.log_search(
  p_query text, p_district text, p_url text, p_matched boolean, p_results integer
) returns void
language plpgsql security definer set search_path = public as $$
declare today date := (now() at time zone 'Asia/Colombo')::date;
begin
  insert into search_log (day, query, district, url, matched, results)
  values (today, left(p_query, 80), coalesce(left(p_district, 40), ''), left(p_url, 200), coalesce(p_matched, false), p_results)
  on conflict (day, query, district) do update
    set count = search_log.count + 1,
        last_seen = now(),
        url = excluded.url,
        matched = excluded.matched,
        results = excluded.results;
  -- Keep six months. Cheap: by the primary key's first column.
  delete from search_log where day < today - 183;
end $$;

revoke all on function public.log_search(text, text, text, boolean, integer) from public, anon, authenticated;
grant execute on function public.log_search(text, text, text, boolean, integer) to service_role;
