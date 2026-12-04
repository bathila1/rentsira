-- ============================================================
-- Show item owners' contact details on their ads.
-- ============================================================
-- Run in the Supabase SQL Editor. Additive and idempotent.
--
-- Owner profiles are public only for people who have a listing
-- (profiles_public_listing_owners, 20261017_lockdown_rls.sql). That rule
-- only looked at VEHICLE listings, so item ads (TVs, tents, BBQs…) could
-- not read their owner's phone and fell back to the contact form.
--
-- Same rule for item ads: anyone may read the contact columns (anon is
-- limited to id, full_name, phone, phoneWhatsapp, avatar_url, is_verified,
-- phone_verified by the column grant) of an owner with a LIVE item ad.
-- Paused, rejected or in-review ads do not expose the owner.

drop policy if exists profiles_public_item_owners on public.profiles;
create policy profiles_public_item_owners on public.profiles
  for select to anon, authenticated
  using (exists (
    select 1 from public.item_listings i
     where i.owner_id = profiles.id
       and i.status = 'active'
  ));
