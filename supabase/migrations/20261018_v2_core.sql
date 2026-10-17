-- ============================================================
-- renta.lk v2 core: moderation, enquiries, OTP, payments, audit
-- ============================================================
-- Run AFTER 20261017_lockdown_rls.sql, in the Supabase SQL Editor.
-- Idempotent: safe to run more than once.
--
-- Security model, in one paragraph:
--   The browser holds only the anon key. Public pages read through the
--   `listings_public` view, which shows active listings only. Owners write
--   their own listings through server actions using their own session, and a
--   trigger stops them touching moderation, boost or ownership columns.
--   Enquiries, OTP codes, orders, payments and the audit log have NO write
--   policies at all: only the server (service-role key) can write them, after
--   validating and rate-limiting the request.
-- ============================================================

-- ── 0. Helper: is this statement running as an API role? ─────
-- Triggers use this to restrict anon/authenticated callers while letting
-- SECURITY DEFINER functions and the service role through.
create or replace function public.is_api_caller()
returns boolean language sql stable as $$
  select current_user in ('anon', 'authenticated');
$$;

-- ── 1. Listings: status, featured, updated_at ───────────────
alter table public.uploaded_rent_vehicles
  add column if not exists status text not null default 'active',
  add column if not exists reject_reason text,
  add column if not exists featured_until timestamptz,
  add column if not exists updated_at timestamptz not null default now();

do $$ begin
  alter table public.uploaded_rent_vehicles
    add constraint uploaded_rent_vehicles_status_check
    check (status in ('pending_review', 'active', 'paused', 'rejected'));
exception when duplicate_object then null; end $$;

create index if not exists uploaded_rent_vehicles_status_idx on public.uploaded_rent_vehicles (status);
create index if not exists uploaded_rent_vehicles_seller_idx on public.uploaded_rent_vehicles (seller_id);

alter table public.uploaded_rent_vehicles enable row level security;

do $$
declare p record;
begin
  for p in select policyname from pg_policies
           where schemaname = 'public' and tablename = 'uploaded_rent_vehicles'
  loop
    execute format('drop policy %I on public.uploaded_rent_vehicles', p.policyname);
  end loop;
end $$;

create policy listings_public_read on public.uploaded_rent_vehicles
  for select to anon, authenticated using (status = 'active');
create policy listings_owner_read on public.uploaded_rent_vehicles
  for select to authenticated using (seller_id = auth.uid());
create policy listings_admin_read on public.uploaded_rent_vehicles
  for select to authenticated using (public.is_admin());
create policy listings_owner_insert on public.uploaded_rent_vehicles
  for insert to authenticated with check (seller_id = auth.uid());
create policy listings_owner_update on public.uploaded_rent_vehicles
  for update to authenticated using (seller_id = auth.uid()) with check (seller_id = auth.uid());
create policy listings_owner_delete on public.uploaded_rent_vehicles
  for delete to authenticated using (seller_id = auth.uid());
create policy listings_admin_write on public.uploaded_rent_vehicles
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Owners may only move their own listing between active and paused. New
-- listings from owners whose phone is not verified wait for review.
-- SECURITY INVOKER on purpose: is_api_caller() reads current_user, which a
-- definer function would always report as the owner.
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
    return new;
  end if;

  new.seller_id := old.seller_id;
  new.bumped_until := old.bumped_until;
  new.featured_until := old.featured_until;
  new.view_count := old.view_count;
  new.reject_reason := old.reject_reason;
  new.manual_seller_name := old.manual_seller_name;
  new.manual_seller_phone := old.manual_seller_phone;
  if not (old.status in ('active', 'paused') and new.status in ('active', 'paused')) then
    new.status := old.status;
  end if;
  return new;
end $$;

drop trigger if exists listings_guard on public.uploaded_rent_vehicles;
create trigger listings_guard before insert or update on public.uploaded_rent_vehicles
  for each row execute function public.listings_guard();

-- What public pages read: active listings, boosted ones first.
-- security_invoker makes the view obey the caller's RLS, not the owner's.
create or replace view public.listings_public with (security_invoker = true) as
select v.*,
  case
    when v.featured_until > now() then 2
    when v.bumped_until > now() then 1
    else 0
  end as boost_rank
from public.uploaded_rent_vehicles v
where v.status = 'active';

grant select on public.listings_public to anon, authenticated;

-- ── 2. Phone verification can no longer be self-granted ─────
-- Extends the profiles trigger from the lockdown migration: phone_verified
-- now changes only through the server's OTP check (service role) or an admin.
create or replace function public.profiles_protect_columns()
returns trigger language plpgsql security invoker set search_path = public as $$
begin
  if not public.is_api_caller() or public.is_admin() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.user_role := 'user';
    new.is_verified := false;
    new.phone_verified := false;
    new.phone_verified_at := null;
    return new;
  end if;

  new.user_role := old.user_role;
  new.is_verified := old.is_verified;
  new.verified_at := old.verified_at;
  new.user_status := old.user_status;
  new.bump_credits := old.bump_credits;
  new.phone_verified := old.phone_verified;
  new.phone_verified_at := old.phone_verified_at;
  -- Changing the number un-verifies it.
  if new.phone is distinct from old.phone then
    new.phone_verified := false;
    new.phone_verified_at := null;
  end if;
  return new;
end $$;

-- ── 3. Boost history ────────────────────────────────────────
create table if not exists public.listing_boosts (
  id          uuid primary key default gen_random_uuid(),
  listing_id  uuid not null references public.uploaded_rent_vehicles (id) on delete cascade,
  user_id     uuid references auth.users (id) on delete set null,
  kind        text not null check (kind in ('bump', 'featured')),
  source      text not null check (source in ('free', 'paid', 'admin')),
  hours       integer not null check (hours > 0 and hours <= 24 * 90),
  order_id    uuid,
  created_at  timestamptz not null default now()
);
create index if not exists listing_boosts_listing_idx on public.listing_boosts (listing_id, created_at desc);
alter table public.listing_boosts enable row level security;
drop policy if exists listing_boosts_owner_read on public.listing_boosts;
create policy listing_boosts_owner_read on public.listing_boosts
  for select to authenticated using (user_id = auth.uid() or public.is_admin());

-- Free bump: owner-only, only while the admin allows free bumps, one per
-- listing every 6 hours. Runs as definer so it can set bumped_until.
create or replace function public.free_bump(p_listing_id uuid, p_hours integer)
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
  select seller_id into v_owner from uploaded_rent_vehicles
    where id = p_listing_id and status = 'active';
  if v_owner is null or v_owner <> auth.uid() then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;
  select max(created_at) into v_last from listing_boosts
    where listing_id = p_listing_id and kind = 'bump';
  if v_last is not null and v_last > now() - interval '6 hours' then
    return jsonb_build_object('ok', false, 'error', 'cooldown', 'retry_at', v_last + interval '6 hours');
  end if;

  update uploaded_rent_vehicles
     set bumped_until = greatest(coalesce(bumped_until, now()), now()) + make_interval(hours => p_hours)
   where id = p_listing_id;
  insert into listing_boosts (listing_id, user_id, kind, source, hours)
    values (p_listing_id, auth.uid(), 'bump', 'free', p_hours);
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public.free_bump(uuid, integer) from public, anon;
grant execute on function public.free_bump(uuid, integer) to authenticated;

-- ── 4. Enquiries (renter requests) ──────────────────────────
create table if not exists public.enquiries (
  id             uuid primary key default gen_random_uuid(),
  ref_code       text not null unique,
  listing_id     uuid references public.uploaded_rent_vehicles (id) on delete set null,
  owner_id       uuid references auth.users (id) on delete set null,
  renter_name    text not null check (char_length(renter_name) between 2 and 80),
  renter_phone   text not null check (renter_phone ~ '^07[0-9]{8}$'),
  phone_verified boolean not null default false,
  payload        jsonb not null default '{}'::jsonb,
  status         text not null default 'new' check (status in ('new', 'seen', 'contacted', 'closed', 'spam')),
  ip_hash        text,
  created_at     timestamptz not null default now()
);
create index if not exists enquiries_owner_idx on public.enquiries (owner_id, created_at desc);
alter table public.enquiries enable row level security;
drop policy if exists enquiries_owner_read on public.enquiries;
create policy enquiries_owner_read on public.enquiries
  for select to authenticated using (owner_id = auth.uid() or public.is_admin());
-- Owners update status through a server action (service role), so no write policy.

-- ── 5. OTP codes (server-only) ──────────────────────────────
create table if not exists public.otp_codes (
  id          uuid primary key default gen_random_uuid(),
  phone       text not null,
  purpose     text not null check (purpose in ('enquiry', 'owner_phone')),
  code_hash   text not null,
  user_id     uuid,
  attempts    integer not null default 0,
  expires_at  timestamptz not null,
  consumed_at timestamptz,
  ip_hash     text,
  created_at  timestamptz not null default now()
);
create index if not exists otp_codes_lookup_idx on public.otp_codes (phone, purpose, created_at desc);
alter table public.otp_codes enable row level security;
-- No policies: unreadable and unwritable through the public API.

-- ── 6. Products, orders, payments ───────────────────────────
create table if not exists public.products (
  id             uuid primary key default gen_random_uuid(),
  code           text not null unique,
  kind           text not null check (kind in ('bump', 'featured')),
  name           text not null,
  description    text not null default '',
  duration_hours integer not null check (duration_hours > 0 and duration_hours <= 24 * 90),
  price_lkr      numeric(10, 2) not null check (price_lkr >= 50 and price_lkr <= 1000000),
  active         boolean not null default true,
  sort           integer not null default 0,
  updated_at     timestamptz not null default now()
);
alter table public.products enable row level security;
drop policy if exists products_public_read on public.products;
create policy products_public_read on public.products
  for select to anon, authenticated using (active or public.is_admin());

-- Starting prices — change them in /admin/products.
insert into public.products (code, kind, name, description, duration_hours, price_lkr, sort) values
  ('bump_1d',     'bump',     'Bump · 1 day',     'Back to the top of search for 24 hours.',            24,  250, 10),
  ('bump_3d',     'bump',     'Bump · 3 days',    'Stay above regular listings for three days.',        72,  600, 20),
  ('bump_7d',     'bump',     'Bump · 7 days',    'A full week above regular listings.',               168, 1200, 30),
  ('featured_7d', 'featured', 'Featured · 7 days','Pinned with a Featured badge on your city and type pages.', 168, 1500, 40),
  ('featured_30d','featured', 'Featured · 30 days','A month of Featured placement.',                     720, 4500, 50)
on conflict (code) do nothing;

create table if not exists public.orders (
  id                 uuid primary key default gen_random_uuid(),
  order_no           text not null unique,
  user_id            uuid not null references auth.users (id) on delete restrict,
  product_id         uuid not null references public.products (id),
  listing_id         uuid references public.uploaded_rent_vehicles (id) on delete set null,
  product_snapshot   jsonb not null,
  amount             numeric(10, 2) not null,
  currency           text not null default 'LKR' check (currency = 'LKR'),
  status             text not null default 'pending'
                     check (status in ('pending', 'paid', 'failed', 'cancelled', 'refunded', 'chargeback')),
  payhere_payment_id text unique,
  method             text,
  card_mask          text,
  status_message     text,
  created_at         timestamptz not null default now(),
  paid_at            timestamptz,
  fulfilled_at       timestamptz
);
create index if not exists orders_user_idx on public.orders (user_id, created_at desc);
create index if not exists orders_status_idx on public.orders (status, created_at);
alter table public.orders enable row level security;
drop policy if exists orders_owner_read on public.orders;
create policy orders_owner_read on public.orders
  for select to authenticated using (user_id = auth.uid() or public.is_admin());

create table if not exists public.payhere_events (
  id           bigserial primary key,
  received_at  timestamptz not null default now(),
  order_no     text,
  payload      jsonb not null,
  signature_ok boolean not null,
  processed    boolean not null default false,
  error        text
);
alter table public.payhere_events enable row level security;

-- Marks an order paid and applies its boost, in one transaction.
-- Idempotent: a repeated notification for a paid order does nothing.
create or replace function public.fulfil_paid_order(
  p_order_no text, p_payment_id text, p_method text, p_card_mask text
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  o orders%rowtype;
  v_kind text;
  v_hours integer;
begin
  select * into o from orders where order_no = p_order_no for update;
  if not found then return jsonb_build_object('ok', false, 'error', 'no_order'); end if;
  if o.status = 'paid' then return jsonb_build_object('ok', true, 'already', true); end if;
  if o.status <> 'pending' then return jsonb_build_object('ok', false, 'error', 'bad_state'); end if;

  v_kind  := o.product_snapshot ->> 'kind';
  v_hours := (o.product_snapshot ->> 'duration_hours')::integer;

  update orders set status = 'paid', paid_at = now(), fulfilled_at = now(),
         payhere_payment_id = p_payment_id, method = p_method, card_mask = p_card_mask
   where id = o.id;

  if o.listing_id is not null then
    if v_kind = 'bump' then
      update uploaded_rent_vehicles
         set bumped_until = greatest(coalesce(bumped_until, now()), now()) + make_interval(hours => v_hours)
       where id = o.listing_id;
    elsif v_kind = 'featured' then
      update uploaded_rent_vehicles
         set featured_until = greatest(coalesce(featured_until, now()), now()) + make_interval(hours => v_hours)
       where id = o.listing_id;
    end if;
    insert into listing_boosts (listing_id, user_id, kind, source, hours, order_id)
      values (o.listing_id, o.user_id, v_kind, 'paid', v_hours, o.id);
  end if;
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public.fulfil_paid_order(text, text, text, text) from public, anon, authenticated;
grant execute on function public.fulfil_paid_order(text, text, text, text) to service_role;

-- ── 7. Audit log (append-only) ──────────────────────────────
create table if not exists public.audit_log (
  id         bigserial primary key,
  actor_id   uuid,
  action     text not null,
  entity     text not null,
  entity_id  text,
  detail     jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists audit_log_created_idx on public.audit_log (created_at desc);
alter table public.audit_log enable row level security;
drop policy if exists audit_log_admin_read on public.audit_log;
create policy audit_log_admin_read on public.audit_log
  for select to authenticated using (public.is_admin());

-- ── 8. Old direct-from-browser bump function ────────────────
-- perform_bump() was called straight from the browser and did not check the
-- admin's free-bump switch. free_bump() above replaces it.
do $$ begin
  revoke execute on function public.perform_bump(uuid, integer) from anon, authenticated;
exception when undefined_function then null; end $$;
