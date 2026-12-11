-- ============================================================
-- renta.lk: ratings & reviews
-- ============================================================
-- PURELY ADDITIVE and idempotent: creates two new tables and one view.
-- Nothing existing is read, changed or deleted. Run in the Supabase SQL Editor.
--
-- Security model:
--   * All writes go through the app's server code (service role) after
--     sign-in, verified phone, Cloudflare Turnstile and rate limits.
--   * The public may read ONLY visible reviews and ONLY safe columns
--     (column-level grants): never reviewer_id, owner_id or reports.
-- ============================================================

create table if not exists public.reviews (
  id             uuid primary key default gen_random_uuid(),
  listing_kind   text not null check (listing_kind in ('vehicle', 'item')),
  listing_id     uuid not null,
  owner_id       uuid references auth.users (id) on delete set null,
  reviewer_id    uuid not null references auth.users (id) on delete cascade,
  reviewer_name  text not null check (char_length(reviewer_name) between 1 and 40),
  rating         smallint not null check (rating between 1 and 5),
  comment        text check (char_length(comment) <= 500),
  status         text not null default 'visible' check (status in ('visible', 'hidden')),
  owner_reply    text check (char_length(owner_reply) <= 300),
  owner_reply_at timestamptz,
  report_count   integer not null default 0,
  owner_seen     boolean not null default false,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (listing_kind, listing_id, reviewer_id)
);
create index if not exists reviews_listing_idx on public.reviews (listing_kind, listing_id, created_at desc);
create index if not exists reviews_owner_idx on public.reviews (owner_id, created_at desc);
create index if not exists reviews_reported_idx on public.reviews (report_count desc, created_at desc);

alter table public.reviews enable row level security;
revoke all on public.reviews from anon, authenticated;
grant select (id, listing_kind, listing_id, reviewer_name, rating, comment, owner_reply, owner_reply_at, created_at, status)
  on public.reviews to anon, authenticated;
drop policy if exists reviews_public_read on public.reviews;
create policy reviews_public_read on public.reviews
  for select to anon, authenticated using (status = 'visible');

create table if not exists public.review_reports (
  review_id    uuid not null references public.reviews (id) on delete cascade,
  reporter_key text not null check (char_length(reporter_key) <= 100),
  reason       text check (char_length(reason) <= 200),
  created_at   timestamptz not null default now(),
  primary key (review_id, reporter_key)
);
alter table public.review_reports enable row level security;
revoke all on public.review_reports from anon, authenticated;

-- security_invoker: the view obeys the caller's RLS and column grants.
create or replace view public.reviews_public with (security_invoker = true) as
  select id, listing_kind, listing_id, reviewer_name, rating, comment, owner_reply, owner_reply_at, created_at
  from public.reviews
  where status = 'visible';
grant select on public.reviews_public to anon, authenticated;
