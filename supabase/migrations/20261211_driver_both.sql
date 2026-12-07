-- ============================================================
-- Vehicle ads: "Self-drive", "With driver" — or both.
-- ============================================================
-- Run in the Supabase SQL Editor, AFTER 20261210_welcome_assisted_business.sql.
-- Idempotent. Existing ads are not changed: an empty driver_mode means
-- "go by with_driver", as before.
--
-- with_driver stays the switch searches filter on: "both" ads keep it true,
-- so they still appear when renters ask for a driver.

begin;

alter table public.uploaded_rent_vehicles
  add column if not exists driver_mode text;

do $$ begin
  alter table public.uploaded_rent_vehicles
    add constraint uploaded_rent_vehicles_driver_mode_check
    check (driver_mode is null or driver_mode in ('self', 'driver', 'both'));
exception when duplicate_object then null; end $$;

-- The public view lists its columns when it is created, so it is rebuilt to
-- include driver_mode (and the stats view that reads it with it).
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
