-- ============================================================
-- Lockdown: close the data leaks found on 2026-10-17
-- ============================================================
-- Found with the public anon key (the key every visitor's browser holds):
--   * booking_requests — every renter's name and phone number was readable.
--   * profiles         — every column of every user was readable, including
--                        user_role and bump_credits.
--   * profiles         — nothing stopped a logged-in user from updating their
--                        own user_role / is_verified / bump_credits.
--
-- Run once in the Supabase dashboard → SQL Editor. It is idempotent.
-- The admin is identified by profiles.user_role = 'admin' (exactly one row
-- today). Confirm that row belongs to the admin account before running.
-- ============================================================

-- ── 1. is_admin() ───────────────────────────────────────────
-- SECURITY DEFINER so it can read profiles without tripping profiles' own RLS
-- (which would otherwise recurse).
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and user_role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- ── 2. booking_requests: anyone may submit, only admin may read/change ──
alter table public.booking_requests enable row level security;

do $$
declare p record;
begin
  for p in
    select policyname from pg_policies
    where schemaname = 'public' and tablename = 'booking_requests'
      and cmd in ('SELECT', 'UPDATE', 'DELETE', 'ALL')
  loop
    execute format('drop policy %I on public.booking_requests', p.policyname);
  end loop;
end $$;

create policy booking_requests_admin_select on public.booking_requests
  for select to authenticated using (public.is_admin());
create policy booking_requests_admin_update on public.booking_requests
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy booking_requests_admin_delete on public.booking_requests
  for delete to authenticated using (public.is_admin());

-- The /book form inserts from the browser. Keep that working, but only for
-- new 'pending' rows (a visitor cannot insert a row pre-marked as handled).
drop policy if exists booking_requests_public_insert on public.booking_requests;
create policy booking_requests_public_insert on public.booking_requests
  for insert to anon, authenticated
  with check (status = 'pending');

-- ── 3. profiles: who can read what ──────────────────────────
alter table public.profiles enable row level security;

do $$
declare p record;
begin
  for p in
    select policyname from pg_policies
    where schemaname = 'public' and tablename = 'profiles'
      and cmd in ('SELECT', 'ALL')
  loop
    execute format('drop policy %I on public.profiles', p.policyname);
  end loop;
end $$;

-- Owners' contact details are deliberately public — they appear on their
-- listings — but only for users who actually have a listing.
create policy profiles_public_listing_owners on public.profiles
  for select to anon, authenticated
  using (exists (
    select 1 from public.uploaded_rent_vehicles v where v.seller_id = profiles.id
  ));
create policy profiles_own_row on public.profiles
  for select to authenticated using (id = auth.uid());
create policy profiles_admin_all on public.profiles
  for select to authenticated using (public.is_admin());

-- Logged-out visitors only ever need the contact columns.
revoke select on public.profiles from anon;
grant select (id, full_name, phone, "phoneWhatsapp", avatar_url, is_verified, phone_verified)
  on public.profiles to anon;

-- If a write policy was "ALL", the loop above removed it; restore own-row writes.
drop policy if exists profiles_own_insert on public.profiles;
create policy profiles_own_insert on public.profiles
  for insert to authenticated with check (id = auth.uid());
drop policy if exists profiles_own_update on public.profiles;
create policy profiles_own_update on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
drop policy if exists profiles_admin_update on public.profiles;
create policy profiles_admin_update on public.profiles
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- ── 4. profiles: privileged columns only change through an admin ──
-- A trigger rather than column grants, because the admin panel writes through
-- the same `authenticated` role as everyone else.
create or replace function public.profiles_protect_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.role() = 'service_role' or public.is_admin() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    -- user_status and bump_credits keep their column defaults on insert;
    -- only the two flags that grant power are forced.
    new.user_role   := 'user';
    new.is_verified := false;
    return new;
  end if;

  new.user_role    := old.user_role;
  new.is_verified  := old.is_verified;
  new.verified_at  := old.verified_at;
  new.user_status  := old.user_status;
  new.bump_credits := old.bump_credits;
  return new;
end;
$$;

drop trigger if exists profiles_protect_columns on public.profiles;
create trigger profiles_protect_columns
  before insert or update on public.profiles
  for each row execute function public.profiles_protect_columns();

-- ── 5. Check the result ─────────────────────────────────────
-- Paste the output of this back so the remaining tables can be reviewed:
-- select tablename, policyname, cmd, roles, qual, with_check
-- from pg_policies where schemaname = 'public' order by tablename, cmd;
