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
 * six hours): hundreds of pages — and every crawler visiting them — share one
 * database read per query instead of each running its own. That is what keeps
 * the database's disk IO low. Owner and admin writes call
 * refreshPublicData() so new or changed ads still appear immediately.
 *
 * Only use this for data that is safe for anyone to read.
 */
export const PUBLIC_DATA_TAG = "public-data";
// 6 h: changes already refresh through the tag; the timer only covers things
// like a bump running out.
const CACHE_SECONDS = 21600;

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
