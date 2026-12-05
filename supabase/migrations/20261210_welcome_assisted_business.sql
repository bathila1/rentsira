-- ============================================================
-- Welcome video · ads posted for customers · business pages
-- ============================================================
-- Run in the Supabase SQL Editor, AFTER every earlier migration.
-- Idempotent: safe to run more than once. No existing ad is changed.

begin;

-- ── 1. Welcome video (admin switch in /admin/settings) ──────
alter table public.site_settings
  add column if not exists welcome_video_enabled boolean not null default false,
  add column if not exists welcome_video_url text;

-- Public bucket for site media (the welcome video). Only the server writes to
-- it, through one-time signed upload URLs — there are no write policies.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-media', 'site-media', true, 50 * 1024 * 1024, array['video/mp4', 'video/webm'])
on conflict (id) do update
  set public = true,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- ── 2. Business pages (/b/<slug>) ───────────────────────────
create table if not exists public.businesses (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,58}[a-z0-9]$'),
  -- Null while an admin-made page waits for its owner to sign up and verify
  -- the page's phone number (they then take it over automatically).
  owner_id      uuid references auth.users (id) on delete set null,
  name          text not null check (char_length(name) between 2 and 80),
  tagline       text check (char_length(tagline) <= 120),
  about         text check (char_length(about) <= 2000),
  logo_url      text check (char_length(logo_url) <= 500),
  cover_url     text check (char_length(cover_url) <= 500),
  phone         text check (phone ~ '^07[0-9]{8}$'),
  whatsapp      text check (whatsapp ~ '^07[0-9]{8}$'),
  district      text check (char_length(district) <= 40),
  address       text check (char_length(address) <= 200),
  status        text not null default 'pending' check (status in ('pending', 'active', 'paused', 'rejected')),
  reject_reason text check (char_length(reject_reason) <= 300),
  verified      boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create unique index if not exists businesses_owner_unique on public.businesses (owner_id) where owner_id is not null;
create index if not exists businesses_status_idx on public.businesses (status);
create index if not exists businesses_phone_idx on public.businesses (phone);

alter table public.businesses enable row level security;
drop policy if exists businesses_public_read on public.businesses;
create policy businesses_public_read on public.businesses
  for select to anon, authenticated using (status = 'active');
drop policy if exists businesses_owner_read on public.businesses;
create policy businesses_owner_read on public.businesses
  for select to authenticated using (owner_id = auth.uid() or public.is_admin());
-- No write policies: owners and admins write through server actions.

-- Vehicle ads can belong to a business page (set by an admin, e.g. ads posted
-- for a rental company). An owner's own ads show on their page anyway.
alter table public.uploaded_rent_vehicles
  add column if not exists business_id uuid references public.businesses (id) on delete set null;
create index if not exists uploaded_rent_vehicles_business_idx on public.uploaded_rent_vehicles (business_id);

-- ── 3. Ads posted by an admin for a customer ────────────────
-- New status: 'awaiting_owner' — prepared by an admin, waiting for the
-- customer to tap the confirmation link we text them.
alter table public.uploaded_rent_vehicles drop constraint if exists uploaded_rent_vehicles_status_check;
alter table public.uploaded_rent_vehicles
  add constraint uploaded_rent_vehicles_status_check
  check (status in ('pending_review', 'active', 'paused', 'rejected', 'awaiting_owner'));

create table if not exists public.ad_confirmations (
  id            uuid primary key default gen_random_uuid(),
  listing_id    uuid not null unique references public.uploaded_rent_vehicles (id) on delete cascade,
  phone         text not null check (phone ~ '^07[0-9]{8}$'),
  name          text check (char_length(name) <= 80),
  token         text not null unique check (char_length(token) between 24 and 64),
  expires_at    timestamptz not null,
  sms_sent_at   timestamptz,
  sms_error     text,
  confirmed_at  timestamptz,
  confirmed_by  text check (confirmed_by in ('link', 'admin')),
  declined_at   timestamptz,
  created_by    uuid references auth.users (id) on delete set null,
  created_at    timestamptz not null default now()
);
alter table public.ad_confirmations enable row level security;
-- No policies: only the server (service key) reads or writes it.

-- Owners can never set business_id themselves (only admins can), on top of
-- the rules the guard already had.
create or replace function public.listings_guard()
returns trigger language plpgsql security invoker set search_path = public as $$
declare verified boolean;
begin
  new.updated_at := now();
  if not public.is_api_caller() or public.is_admin() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    select coalesce(phone_verified, false) into verified from profiles where id = auth.uid();
    new.status := case when verified then 'active' else 'pending_review' end;
    new.reject_reason := null;
    new.bumped_until := null;
    new.featured_until := null;
    new.view_count := 0;
    new.business_id := null;
    return new;
  end if;

  new.seller_id := old.seller_id;
  new.bumped_until := old.bumped_until;
  new.featured_until := old.featured_until;
  new.view_count := old.view_count;
  new.reject_reason := old.reject_reason;
  new.manual_seller_name := old.manual_seller_name;
  new.manual_seller_phone := old.manual_seller_phone;
  new.business_id := old.business_id;
  if not (old.status in ('active', 'paused') and new.status in ('active', 'paused')) then
    new.status := old.status;
  end if;
  return new;
end $$;

-- The public view lists its columns when it is created, so it is rebuilt to
-- include business_id (and the stats view that reads it is rebuilt with it).
drop view if exists public.listing_stats;
drop view if exists public.listings_public;

create view public.listings_public with (security_invoker = true) as
select v.*,
  case
    when v.featured_until > now() then 2
    when v.bumped_until > now() then 1
    else 0
  end as boost_rank
from public.uploaded_rent_vehicles v
where v.status = 'active';
grant select on public.listings_public to anon, authenticated;

create view public.listing_stats with (security_invoker = true) as
select 'vehicle'::text as kind,
       type          as key,
       null::text    as section,
       district,
       count(*)::int as n,
       min(nullif(daily_rate, 0))::int as min_rate
  from public.listings_public
 group by type, district
union all
select 'item'::text,
       type_slug,
       section,
       district,
       count(*)::int,
       min(price_daily)::int
  from public.item_listings_public
 group by type_slug, section, district;
grant select on public.listing_stats to anon, authenticated;

commit;
