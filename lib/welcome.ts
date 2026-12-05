import { cache } from "react";
import { createPublicClient } from "@/utils/supabase/public";

/**
 * The welcome video shown once to first-time visitors (admin → Settings).
 *
 * Read through the cookie-free cached client so every page stays static; the
 * admin's save refreshes the cache. Returns null while it's switched off, has
 * no video, or the columns don't exist yet (migration not run).
 */
export const getWelcomeVideo = cache(async (): Promise<string | null> => {
  try {
    const { data, error } = await createPublicClient()
      .from("site_settings")
      .select("welcome_video_enabled, welcome_video_url")
      .eq("id", 1)
      .maybeSingle();
    if (error || !data?.welcome_video_enabled) return null;
    return isAllowedVideoUrl(data.welcome_video_url) ? data.welcome_video_url : null;
  } catch {
    return null;
  }
});

/** Our own storage bucket or a file in /public — the only sources the CSP allows. */
export function isAllowedVideoUrl(url: unknown): url is string {
  if (typeof url !== "string" || url.length > 500) return false;
  if (/^\/[a-zA-Z0-9/_.-]+\.(mp4|webm)$/.test(url)) return true;
  const base = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/site-media/`;
  return url.startsWith(base) && /^[a-zA-Z0-9/_.-]+\.(mp4|webm)$/.test(url.slice(base.length));
}
