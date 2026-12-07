import "server-only";
import { after } from "next/server";
import { createServiceClient } from "./supabase";
import { rateLimit } from "./ratelimit";
import { countFor, getInventory, sectionCount } from "@/lib/listings";
import type { SearchIntent } from "@/lib/search";

/**
 * Notes what someone searched for (Admin → Searches), after the response is
 * sent, so searching is never slowed down. Private: only the words (phone
 * numbers and emails blanked), the district and where it led — never who.
 * Capped per device so nobody can flood the log.
 */
export function logSearch(raw: string, intent: SearchIntent | null, url: string, ipHash: string) {
  const query = raw
    .toLowerCase()
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, "<email>")
    .replace(/(?:\+?94|0)7\d[\s-]?\d{3}[\s-]?\d{4}/g, "<phone>")
    .replace(/[^\p{L}\p{N}<>\s&'.-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
  if (query.length < 2) return;
  // Category pages carry no typed text; a free-text search page does — rebuild
  // its link from the cleaned words so nothing private is stored there either.
  const landed = url.startsWith("/search") ? `/search?q=${encodeURIComponent(query)}` : url.split("?")[0];

  const run = async () => {
    try {
      const limit = await rateLimit(`search-log:${ipHash}`, 60, 60 * 60);
      if (!limit.ok) return;
      let results: number | null = null;
      if (intent?.category || intent?.section) {
        const inv = await getInventory();
        results = intent.category ? countFor(inv, intent.category, intent.district) : sectionCount(inv, intent.section!.slug, intent.district);
      }
      await createServiceClient().rpc("log_search", {
        p_query: query,
        p_district: intent?.district?.slug ?? "",
        p_url: landed.slice(0, 200),
        p_matched: !!(intent?.category || intent?.section),
        p_results: results,
      });
    } catch {
      // Never let note-taking affect search.
    }
  };
  try {
    after(run);
  } catch {
    void run();
  }
}
