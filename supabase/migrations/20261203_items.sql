-- ============================================================
-- renta.lk hub: item ads (tents, BBQ machines, speakers, …)
-- ============================================================
-- Run AFTER 20261017_lockdown_rls.sql and 20261018_v2_core.sql, in the
-- Supabase SQL Editor. Idempotent: safe to run more than once.
--
-- PURELY ADDITIVE. Nothing here reads, changes or deletes the vehicle table
-- (uploaded_rent_vehicles): the first customers' listings are untouched.
--
-- Security model:
--   * item_types: the public sees approved types only. Owners may *suggest* a
--     type (insert), which is always forced to 'pending'. Only an admin
--     (service role) approves, merges or rejects — so nothing an owner types
--     becomes a public page until reviewed.
--   * item_listings: public reads active ads through item_listings_public.
--     Owners write their own rows through their session; a trigger forces
--     ownership, status and boosts so an owner can't self-approve, boost, or
--     post under an unapproved type.
-- ============================================================

do $$ begin
  if not exists (select 1 from pg_proc where proname = 'is_admin') then
    raise exception 'Run 20261017_lockdown_rls.sql and 20261018_v2_core.sql first.';
  end if;
end $$;

create or replace function public.is_api_caller()
returns boolean language sql stable as $$
  select current_user in ('anon', 'authenticated');
$$;

-- ── 1. Item types ───────────────────────────────────────────
create table if not exists public.item_types (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique check (slug ~ '^[a-z0-9-]{2,60}-rent$'),
  noun          text not null check (char_length(noun) between 2 and 40),
  plural        text not null check (char_length(plural) between 2 and 44),
  section       text not null check (section in ('camping-gear','bbq-party','sound-lighting','event-items','cameras-drones','tools-machinery','electronics','sports-outdoor','baby-kids','clothing-costumes','musical-instruments')),
  synonyms      text[] not null default '{}',
  status        text not null default 'pending' check (status in ('pending','approved','rejected','merged')),
  merged_into   text,
  reject_reason text,
  suggested_by  uuid references auth.users (id) on delete set null,
  reviewed_by   uuid references auth.users (id) on delete set null,
  reviewed_at   timestamptz,
  created_at    timestamptz not null default now()
);
create index if not exists item_types_status_idx on public.item_types (status);

alter table public.item_types enable row level security;
drop policy if exists item_types_read on public.item_types;
drop policy if exists item_types_admin_read on public.item_types;
drop policy if exists item_types_suggest on public.item_types;
-- Pending suggestions are visible to signed-in owners too, so a second owner
-- suggesting the same thing joins the existing suggestion instead of failing.
create policy item_types_read on public.item_types
  for select to anon, authenticated
  using (status = 'approved' or (auth.role() = 'authenticated' and status = 'pending'));
create policy item_types_admin_read on public.item_types
  for select to authenticated using (public.is_admin());
create policy item_types_suggest on public.item_types
  for insert to authenticated with check (suggested_by = auth.uid());

create or replace function public.item_types_guard()
returns trigger language plpgsql security invoker set search_path = public as $$
begin
  if not public.is_api_caller() or public.is_admin() then
    return new;
  end if;
  -- Owners can only ever create a pending suggestion in their own name.
  new.status := 'pending';
  new.suggested_by := auth.uid();
  new.synonyms := '{}';
  new.merged_into := null;
  new.reject_reason := null;
  new.reviewed_by := null;
  new.reviewed_at := null;
  return new;
end $$;

drop trigger if exists item_types_guard on public.item_types;
create trigger item_types_guard before insert or update on public.item_types
  for each row execute function public.item_types_guard();

-- The built-in types (mirrors ITEM_SEEDS in lib/catalog.ts).
insert into public.item_types (slug, noun, plural, section, status) values
  ('tent-rent', 'Tent', 'Tents', 'camping-gear', 'approved'),
  ('sleeping-bag-rent', 'Sleeping Bag', 'Sleeping Bags', 'camping-gear', 'approved'),
  ('hiking-backpack-rent', 'Hiking Backpack', 'Hiking Backpacks', 'camping-gear', 'approved'),
  ('camping-stove-rent', 'Camping Stove', 'Camping Stoves', 'camping-gear', 'approved'),
  ('camping-chair-rent', 'Camping Chair', 'Camping Chairs', 'camping-gear', 'approved'),
  ('hammock-rent', 'Hammock', 'Hammocks', 'camping-gear', 'approved'),
  ('cooler-box-rent', 'Cooler Box', 'Cooler Boxes', 'camping-gear', 'approved'),
  ('camping-lantern-rent', 'Camping Lantern', 'Camping Lanterns', 'camping-gear', 'approved'),
  ('sleeping-mat-rent', 'Sleeping Mat', 'Sleeping Mats', 'camping-gear', 'approved'),
  ('trekking-pole-rent', 'Trekking Pole', 'Trekking Poles', 'camping-gear', 'approved'),
  ('camping-table-rent', 'Camping Table', 'Camping Tables', 'camping-gear', 'approved'),
  ('camping-cookware-rent', 'Camping Cookware', 'Camping Cookware', 'camping-gear', 'approved'),
  ('bbq-machine-rent', 'BBQ Machine', 'BBQ Machines', 'bbq-party', 'approved'),
  ('chafing-dish-rent', 'Chafing Dish', 'Chafing Dishes', 'bbq-party', 'approved'),
  ('popcorn-machine-rent', 'Popcorn Machine', 'Popcorn Machines', 'bbq-party', 'approved'),
  ('cotton-candy-machine-rent', 'Cotton Candy Machine', 'Cotton Candy Machines', 'bbq-party', 'approved'),
  ('bouncy-castle-rent', 'Bouncy Castle', 'Bouncy Castles', 'bbq-party', 'approved'),
  ('gas-cooker-rent', 'Gas Cooker', 'Gas Cookers', 'bbq-party', 'approved'),
  ('cooking-pot-rent', 'Cooking Pot', 'Cooking Pots', 'bbq-party', 'approved'),
  ('chocolate-fountain-rent', 'Chocolate Fountain', 'Chocolate Fountains', 'bbq-party', 'approved'),
  ('juice-dispenser-rent', 'Juice Dispenser', 'Juice Dispensers', 'bbq-party', 'approved'),
  ('hot-dog-machine-rent', 'Hot Dog Machine', 'Hot Dog Machines', 'bbq-party', 'approved'),
  ('ice-cream-machine-rent', 'Ice Cream Machine', 'Ice Cream Machines', 'bbq-party', 'approved'),
  ('jbl-speaker-rent', 'JBL Speaker', 'JBL Speakers', 'sound-lighting', 'approved'),
  ('pa-system-rent', 'PA System', 'PA Systems', 'sound-lighting', 'approved'),
  ('dj-equipment-rent', 'DJ Equipment', 'DJ Equipment', 'sound-lighting', 'approved'),
  ('party-light-rent', 'Party Light', 'Party Lights', 'sound-lighting', 'approved'),
  ('microphone-rent', 'Microphone', 'Microphones', 'sound-lighting', 'approved'),
  ('fog-machine-rent', 'Fog Machine', 'Fog Machines', 'sound-lighting', 'approved'),
  ('karaoke-set-rent', 'Karaoke Set', 'Karaoke Sets', 'sound-lighting', 'approved'),
  ('led-wall-rent', 'LED Wall', 'LED Walls', 'sound-lighting', 'approved'),
  ('walkie-talkie-rent', 'Walkie Talkie', 'Walkie Talkies', 'sound-lighting', 'approved'),
  ('event-canopy-rent', 'Event Canopy', 'Event Canopies', 'event-items', 'approved'),
  ('chair-rent', 'Chair', 'Chairs', 'event-items', 'approved'),
  ('table-rent', 'Table', 'Tables', 'event-items', 'approved'),
  ('wedding-decoration-rent', 'Wedding Decoration', 'Wedding Decorations', 'event-items', 'approved'),
  ('stage-rent', 'Stage', 'Stages', 'event-items', 'approved'),
  ('chair-cover-rent', 'Chair Cover', 'Chair Covers', 'event-items', 'approved'),
  ('red-carpet-rent', 'Red Carpet', 'Red Carpets', 'event-items', 'approved'),
  ('photo-booth-rent', 'Photo Booth', 'Photo Booths', 'event-items', 'approved'),
  ('dance-floor-rent', 'Dance Floor', 'Dance Floors', 'event-items', 'approved'),
  ('flower-stand-rent', 'Flower Stand', 'Flower Stands', 'event-items', 'approved'),
  ('buffet-set-rent', 'Buffet Set', 'Buffet Sets', 'event-items', 'approved'),
  ('camera-rent', 'Camera', 'Cameras', 'cameras-drones', 'approved'),
  ('camera-lens-rent', 'Camera Lens', 'Camera Lenses', 'cameras-drones', 'approved'),
  ('gopro-rent', 'GoPro', 'GoPros', 'cameras-drones', 'approved'),
  ('drone-rent', 'Drone', 'Drones', 'cameras-drones', 'approved'),
  ('tripod-rent', 'Tripod', 'Tripods', 'cameras-drones', 'approved'),
  ('gimbal-rent', 'Gimbal', 'Gimbals', 'cameras-drones', 'approved'),
  ('studio-light-rent', 'Studio Light', 'Studio Lights', 'cameras-drones', 'approved'),
  ('ring-light-rent', 'Ring Light', 'Ring Lights', 'cameras-drones', 'approved'),
  ('360-camera-rent', '360 Camera', '360 Cameras', 'cameras-drones', 'approved'),
  ('binoculars-rent', 'Binoculars', 'Binoculars', 'cameras-drones', 'approved'),
  ('generator-rent', 'Generator', 'Generators', 'tools-machinery', 'approved'),
  ('concrete-mixer-rent', 'Concrete Mixer', 'Concrete Mixers', 'tools-machinery', 'approved'),
  ('scaffolding-rent', 'Scaffolding', 'Scaffolding', 'tools-machinery', 'approved'),
  ('ladder-rent', 'Ladder', 'Ladders', 'tools-machinery', 'approved'),
  ('pressure-washer-rent', 'Pressure Washer', 'Pressure Washers', 'tools-machinery', 'approved'),
  ('power-tool-rent', 'Power Tool', 'Power Tools', 'tools-machinery', 'approved'),
  ('welding-machine-rent', 'Welding Machine', 'Welding Machines', 'tools-machinery', 'approved'),
  ('water-pump-rent', 'Water Pump', 'Water Pumps', 'tools-machinery', 'approved'),
  ('grass-cutter-rent', 'Grass Cutter', 'Grass Cutters', 'tools-machinery', 'approved'),
  ('plate-compactor-rent', 'Plate Compactor', 'Plate Compactors', 'tools-machinery', 'approved'),
  ('tile-cutter-rent', 'Tile Cutter', 'Tile Cutters', 'tools-machinery', 'approved'),
  ('chainsaw-rent', 'Chainsaw', 'Chainsaws', 'tools-machinery', 'approved'),
  ('projector-rent', 'Projector', 'Projectors', 'electronics', 'approved'),
  ('tv-rent', 'TV', 'TVs', 'electronics', 'approved'),
  ('fridge-rent', 'Fridge', 'Fridges', 'electronics', 'approved'),
  ('laptop-rent', 'Laptop', 'Laptops', 'electronics', 'approved'),
  ('gaming-console-rent', 'Gaming Console', 'Gaming Consoles', 'electronics', 'approved'),
  ('air-cooler-rent', 'Air Cooler', 'Air Coolers', 'electronics', 'approved'),
  ('portable-ac-rent', 'Portable AC', 'Portable ACs', 'electronics', 'approved'),
  ('washing-machine-rent', 'Washing Machine', 'Washing Machines', 'electronics', 'approved'),
  ('printer-rent', 'Printer', 'Printers', 'electronics', 'approved'),
  ('tablet-rent', 'Tablet', 'Tablets', 'electronics', 'approved'),
  ('water-dispenser-rent', 'Water Dispenser', 'Water Dispensers', 'electronics', 'approved'),
  ('bicycle-rent', 'Bicycle', 'Bicycles', 'sports-outdoor', 'approved'),
  ('surfboard-rent', 'Surfboard', 'Surfboards', 'sports-outdoor', 'approved'),
  ('kayak-rent', 'Kayak', 'Kayaks', 'sports-outdoor', 'approved'),
  ('diving-gear-rent', 'Diving Gear', 'Diving Gear', 'sports-outdoor', 'approved'),
  ('fishing-rod-rent', 'Fishing Rod', 'Fishing Rods', 'sports-outdoor', 'approved'),
  ('electric-scooter-rent', 'Electric Scooter', 'Electric Scooters', 'sports-outdoor', 'approved'),
  ('skateboard-rent', 'Skateboard', 'Skateboards', 'sports-outdoor', 'approved'),
  ('golf-set-rent', 'Golf Set', 'Golf Sets', 'sports-outdoor', 'approved'),
  ('life-jacket-rent', 'Life Jacket', 'Life Jackets', 'sports-outdoor', 'approved'),
  ('treadmill-rent', 'Treadmill', 'Treadmills', 'sports-outdoor', 'approved'),
  ('baby-stroller-rent', 'Baby Stroller', 'Baby Strollers', 'baby-kids', 'approved'),
  ('baby-car-seat-rent', 'Baby Car Seat', 'Baby Car Seats', 'baby-kids', 'approved'),
  ('baby-cot-rent', 'Baby Cot', 'Baby Cots', 'baby-kids', 'approved'),
  ('high-chair-rent', 'High Chair', 'High Chairs', 'baby-kids', 'approved'),
  ('baby-carrier-rent', 'Baby Carrier', 'Baby Carriers', 'baby-kids', 'approved'),
  ('baby-walker-rent', 'Baby Walker', 'Baby Walkers', 'baby-kids', 'approved'),
  ('kids-ride-on-car-rent', 'Kids Ride-On Car', 'Kids Ride-On Cars', 'baby-kids', 'approved'),
  ('wedding-saree-rent', 'Wedding Saree', 'Wedding Sarees', 'clothing-costumes', 'approved'),
  ('groom-suit-rent', 'Groom Suit', 'Groom Suits', 'clothing-costumes', 'approved'),
  ('wedding-dress-rent', 'Wedding Dress', 'Wedding Dresses', 'clothing-costumes', 'approved'),
  ('costume-rent', 'Costume', 'Costumes', 'clothing-costumes', 'approved'),
  ('bridal-jewellery-rent', 'Bridal Jewellery', 'Bridal Jewellery', 'clothing-costumes', 'approved'),
  ('graduation-gown-rent', 'Graduation Gown', 'Graduation Gowns', 'clothing-costumes', 'approved'),
  ('guitar-rent', 'Guitar', 'Guitars', 'musical-instruments', 'approved'),
  ('keyboard-rent', 'Keyboard', 'Keyboards', 'musical-instruments', 'approved'),
  ('drum-kit-rent', 'Drum Kit', 'Drum Kits', 'musical-instruments', 'approved'),
  ('violin-rent', 'Violin', 'Violins', 'musical-instruments', 'approved'),
  ('traditional-drum-rent', 'Traditional Drum', 'Traditional Drums', 'musical-instruments', 'approved')
on conflict (slug) do nothing;

-- ── 2. Item ads ─────────────────────────────────────────────
create table if not exists public.item_listings (
  id              uuid primary key default gen_random_uuid(),
  owner_id        uuid not null references auth.users (id) on delete cascade,
  section         text not null,
  type_slug       text not null,
  pending_type_id uuid references public.item_types (id) on delete set null,
  title           text not null check (char_length(title) between 3 and 80),
  description     text not null default '' check (char_length(description) <= 1500),
  district        text not null,
  town            text check (char_length(town) <= 40),
  price_daily     integer check (price_daily is null or price_daily between 50 and 10000000),
  price_weekly    integer check (price_weekly is null or price_weekly between 50 and 10000000),
  price_event     integer check (price_event is null or price_event between 50 and 10000000),
  quantity        integer not null default 1 check (quantity between 1 and 999),
  delivery        boolean not null default false,
  image_urls      text[] not null default '{}' check (cardinality(image_urls) between 1 and 10),
  status          text not null default 'pending_review' check (status in ('pending_review','active','paused','rejected')),
  reject_reason   text,
  bumped_until    timestamptz,
  featured_until  timestamptz,
  view_count      integer not null default 0,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index if not exists item_listings_status_idx  on public.item_listings (status);
create index if not exists item_listings_owner_idx   on public.item_listings (owner_id);
create index if not exists item_listings_type_idx    on public.item_listings (type_slug, status);
create index if not exists item_listings_section_idx on public.item_listings (section, status);
create index if not exists item_listings_pending_idx on public.item_listings (pending_type_id) where pending_type_id is not null;

alter table public.item_listings enable row level security;
do $$
declare p record;
begin
  for p in select policyname from pg_policies where schemaname = 'public' and tablename = 'item_listings'
  loop
    execute format('drop policy %I on public.item_listings', p.policyname);
  end loop;
end $$;

create policy item_listings_public_read on public.item_listings
  for select to anon, authenticated using (status = 'active');
create policy item_listings_owner_read on public.item_listings
  for select to authenticated using (owner_id = auth.uid());
create policy item_listings_admin_read on public.item_listings
  for select to authenticated using (public.is_admin());
create policy item_listings_owner_insert on public.item_listings
  for insert to authenticated with check (owner_id = auth.uid());
create policy item_listings_owner_update on public.item_listings
  for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy item_listings_owner_delete on public.item_listings
  for delete to authenticated using (owner_id = auth.uid());

-- What owners may change, enforced in the database. SECURITY INVOKER on
-- purpose: is_api_caller() reads current_user.
create or replace function public.item_listings_guard()
returns trigger language plpgsql security invoker set search_path = public as $$
declare
  verified boolean;
  t record;
begin
  new.updated_at := now();
  if not public.is_api_caller() or public.is_admin() then
    return new;
  end if;

  -- The type must be approved, or a pending suggestion (which keeps the ad
  -- in review). Section always comes from the type.
  if new.pending_type_id is not null then
    select slug, section, status into t from item_types where id = new.pending_type_id;
    if t is null or t.status <> 'pending' then
      raise exception 'Unknown or already reviewed item type';
    end if;
  else
    select slug, section, status into t from item_types where slug = new.type_slug and status = 'approved';
    if t is null then
      raise exception 'Unknown item type';
    end if;
  end if;
  new.type_slug := t.slug;
  new.section := t.section;

  select coalesce(phone_verified, false) into verified from profiles where id = auth.uid();

  if tg_op = 'INSERT' then
    new.owner_id := auth.uid();
    new.status := case when verified and new.pending_type_id is null then 'active' else 'pending_review' end;
    new.reject_reason := null;
    new.bumped_until := null;
    new.featured_until := null;
    new.view_count := 0;
    return new;
  end if;

  new.owner_id := old.owner_id;
  new.created_at := old.created_at;
  new.bumped_until := old.bumped_until;
  new.featured_until := old.featured_until;
  new.view_count := old.view_count;
  new.reject_reason := old.reject_reason;

  if new.pending_type_id is not null then
    -- Moving to a not-yet-approved type always means review.
    new.status := case when old.status = 'rejected' then 'rejected' else 'pending_review' end;
  elsif old.status = 'pending_review' and old.reject_reason is null then
    -- Waiting only on phone verification or a type that's now a known one.
    new.status := case when verified then 'active' else 'pending_review' end;
  elsif not (old.status in ('active', 'paused') and new.status in ('active', 'paused')) then
    new.status := old.status;
  end if;
  return new;
end $$;

drop trigger if exists item_listings_guard on public.item_listings;
create trigger item_listings_guard before insert or update on public.item_listings
  for each row execute function public.item_listings_guard();

-- What public pages read: active ads, boosted ones first.
create or replace view public.item_listings_public with (security_invoker = true) as
select i.*,
  case
    when i.featured_until > now() then 2
    when i.bumped_until > now() then 1
    else 0
  end as boost_rank
from public.item_listings i
where i.status = 'active';

grant select on public.item_listings_public to anon, authenticated;
grant select on public.item_types to anon, authenticated;
grant insert on public.item_types to authenticated;
grant select, insert, update, delete on public.item_listings to authenticated;
grant select on public.item_listings to anon;
