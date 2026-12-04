-- ============================================================
-- Phone notifications for admins (Web Push).
-- ============================================================
-- Run in the Supabase SQL Editor. Additive and idempotent.
--
-- One row per admin device that tapped "Notify me on this phone". Only the
-- server (service key) reads or writes it: RLS is on and there are no
-- policies, so the public and signed-in keys cannot see or add rows.

create table if not exists public.push_subscriptions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  endpoint    text not null unique check (char_length(endpoint) <= 1000),
  p256dh      text not null check (char_length(p256dh) <= 200),
  auth        text not null check (char_length(auth) <= 100),
  user_agent  text check (char_length(user_agent) <= 300),
  created_at  timestamptz not null default now()
);
create index if not exists push_subscriptions_user_idx on public.push_subscriptions (user_id);

alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from anon, authenticated;
