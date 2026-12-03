-- ============================================================
-- Item ads: free bump (same rules as vehicles).
-- ============================================================
-- Run AFTER 20261203_items.sql in the Supabase SQL Editor.
-- Additive and idempotent: one new table, one new function.

create table if not exists public.item_boosts (
  id          uuid primary key default gen_random_uuid(),
  listing_id  uuid not null references public.item_listings (id) on delete cascade,
  user_id     uuid references auth.users (id) on delete set null,
  kind        text not null check (kind in ('bump', 'featured')),
  source      text not null default 'free',
  hours       integer not null,
  created_at  timestamptz not null default now()
);
create index if not exists item_boosts_listing_idx on public.item_boosts (listing_id, created_at desc);

alter table public.item_boosts enable row level security;
drop policy if exists item_boosts_owner_read on public.item_boosts;
create policy item_boosts_owner_read on public.item_boosts
  for select to authenticated using (user_id = auth.uid() or public.is_admin());
-- No insert/update/delete policies: only the function below writes.

-- Owner-only, only while the admin allows free bumps, one per ad every
-- 6 hours. SECURITY DEFINER so it can set bumped_until, which the owner
-- guard trigger otherwise protects.
create or replace function public.free_bump_item(p_listing_id uuid, p_hours integer)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_owner uuid;
  v_last  timestamptz;
  v_free  boolean;
begin
  if p_hours not in (24, 48, 72) then
    return jsonb_build_object('ok', false, 'error', 'invalid_duration');
  end if;
  select free_bump_enabled into v_free from site_settings where id = 1;
  if not coalesce(v_free, false) then
    return jsonb_build_object('ok', false, 'error', 'free_bumps_disabled');
  end if;
  select owner_id into v_owner from item_listings
    where id = p_listing_id and status = 'active';
  if v_owner is null or v_owner <> auth.uid() then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;
  select max(created_at) into v_last from item_boosts
    where listing_id = p_listing_id and kind = 'bump';
  if v_last is not null and v_last > now() - interval '6 hours' then
    return jsonb_build_object('ok', false, 'error', 'cooldown', 'retry_at', v_last + interval '6 hours');
  end if;

  update item_listings
     set bumped_until = greatest(coalesce(bumped_until, now()), now()) + make_interval(hours => p_hours)
   where id = p_listing_id;
  insert into item_boosts (listing_id, user_id, kind, source, hours)
    values (p_listing_id, auth.uid(), 'bump', 'free', p_hours);
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public.free_bump_item(uuid, integer) from public, anon;
grant execute on function public.free_bump_item(uuid, integer) to authenticated;
