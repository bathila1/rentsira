import { createClient as createSupabaseClient } from "@supabase/supabase-js";

/**
 * Cookie-free Supabase client for reading PUBLIC data on the server.
 *
 * Why this exists: utils/supabase/server.ts calls `cookies()`, and any page
 * that touches cookies is forced into dynamic rendering by Next.js. Public
 * listing pages do not depend on who is viewing them, so they read through
 * the anon key with no cookies and can be prerendered and revalidated.
 *
 * Every read also goes through Next's shared Data Cache (tag "public-data",
 * one hour): every page — and every crawler visiting them — shares the same
 * few whole-table reads ("snapshots", see lib/listings.ts) instead of running
 * its own. Owner and admin writes call refreshPublicData() so new or changed
 * ads appear immediately.
 *
 * Only use this for data that is safe for anyone to read.
 */
export const PUBLIC_DATA_TAG = "public-data";
// 1 h: changes already refresh through the tag; the timer only catches edits
// made outside the site (e.g. in the Supabase dashboard). With the snapshots
// that is about six reads an hour, so there's no need to stretch it.
const CACHE_SECONDS = 3600;

const cachedFetch: typeof fetch = (input, init) => {
  const method = (init?.method ?? "GET").toUpperCase();
  if (method !== "GET" && method !== "HEAD") return fetch(input, init);
  return fetch(input, { ...init, next: { revalidate: CACHE_SECONDS, tags: [PUBLIC_DATA_TAG] } });
};

export function createPublicClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
      global: { fetch: cachedFetch },
    },
  );
}
