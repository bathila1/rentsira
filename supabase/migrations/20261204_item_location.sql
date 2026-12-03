-- ============================================================
-- Item ads: optional exact location (map picker).
-- ============================================================
-- Run AFTER 20261203_items.sql in the Supabase SQL Editor.
-- Additive and idempotent: adds two nullable columns; no existing row changes.

alter table public.item_listings
  add column if not exists latitude  double precision check (latitude  is null or latitude  between 5.8 and 10),
  add column if not exists longitude double precision check (longitude is null or longitude between 79.4 and 82);

-- The public view lists i.* — recreate it so the new columns show through.
drop view if exists public.item_listings_public;
create view public.item_listings_public with (security_invoker = true) as
select i.*,
  case
    when i.featured_until > now() then 2
    when i.bumped_until > now() then 1
    else 0
  end as boost_rank
from public.item_listings i
where i.status = 'active';

grant select on public.item_listings_public to anon, authenticated;
