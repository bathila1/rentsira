-- ============================================================
-- Listing counts + lowest prices, totalled in the database.
-- ============================================================
-- Run AFTER 20261203_items.sql in the Supabase SQL Editor.
-- Additive and idempotent: one read-only view, no data changes.
--
-- The site uses these numbers everywhere (home badges, "from Rs …/day",
-- district chips, sitemap). Before this view it downloaded every listing's
-- type/district/price and counted in the app; now it reads one row per
-- category × district, however many ads there are.

create or replace view public.listing_stats with (security_invoker = true) as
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
