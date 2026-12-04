-- ============================================================
-- Close direct public writes that skip the bot check + rate limits.
-- ============================================================
-- Run in the Supabase SQL Editor. Idempotent. No data is deleted.
--
-- The public (anon) key is in every browser, so anything it may INSERT can
-- be spammed straight at Supabase, skipping Turnstile and the server's rate
-- limits. The site now writes these tables only from the server, with the
-- service key (which RLS does not restrict), so the public policies go:
--
--   booking_requests  — the old v1 /book form; v2 does not use it.
--   contact_messages  — the contact form now saves on the server.
--
-- Admins keep reading both (admin pages use the service key).

do $$
declare p record;
begin
  for p in
    select tablename, policyname
      from pg_policies
     where schemaname = 'public'
       and tablename in ('booking_requests', 'contact_messages')
       and cmd in ('INSERT', 'UPDATE', 'DELETE', 'ALL')
       and (roles && array['anon', 'public']::name[])
  loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
    raise notice 'dropped % on %', p.policyname, p.tablename;
  end loop;
end $$;

revoke insert, update, delete on public.booking_requests from anon;
revoke insert, update, delete on public.contact_messages from anon;

-- ── Photo bucket: only what the server produces ──────────────────────────
-- Every photo is re-encoded to WebP (max 1600 px) by the uploadPhoto server
-- action before it is stored. Locking the bucket to that means a direct
-- upload with someone's session cannot store SVG/HTML (script) files or
-- oversized files. Existing photos are not touched.
update storage.buckets
   set allowed_mime_types = array['image/webp'],
       file_size_limit    = 3 * 1024 * 1024
 where id = 'vehicle-images';

-- ── Check: anything else the public key may still write? ──────────────
-- Expected: no rows. If a row appears, send it to the developer.
select tablename, policyname, cmd, roles
  from pg_policies
 where schemaname = 'public'
   and cmd in ('INSERT', 'UPDATE', 'DELETE', 'ALL')
   and (roles && array['anon', 'public']::name[])
 order by tablename;
