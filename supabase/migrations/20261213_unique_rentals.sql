-- ============================================================
-- "Unique Rentals": a home for one-of-a-kind items.
-- ============================================================
-- Run in the Supabase SQL Editor. Additive and idempotent: it only ALLOWS
-- one more section and adds one item type. No existing row is changed.
--
-- Owners post things that fit no other section here (e.g. an iron shop
-- frame): they pick "Unique Rentals" and name the item; as with every new
-- item type, an admin approves the name and the ad goes live.

begin;

-- Allow the new section for item types (the list was fixed in 20261203).
alter table public.item_types drop constraint if exists item_types_section_check;
alter table public.item_types
  add constraint item_types_section_check
  check (section in ('camping-gear','bbq-party','sound-lighting','event-items','cameras-drones',
                     'tools-machinery','electronics','sports-outdoor','baby-kids','clothing-costumes',
                     'musical-instruments','unique-rentals'));

-- First built-in type (mirrors ITEM_SEEDS in lib/catalog.ts).
insert into public.item_types (slug, noun, plural, section, status)
values ('shop-frame-rent', 'Shop Frame', 'Shop Frames', 'unique-rentals', 'approved')
on conflict (slug) do nothing;

commit;
