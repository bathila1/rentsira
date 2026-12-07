import { NextRequest, NextResponse } from "next/server";
import { SITE_URL } from "@/utils/seo";
import { understand, urlFor } from "@/lib/search";
import { rateLimit } from "@/lib/server/ratelimit";
import { hashIp, ipFromHeaders } from "@/lib/server/request";
import { logSearch } from "@/lib/server/search-log";

/**
 * POST /api/search  { query, district?, section? }  →  { url }
 *
 * Turns plain words ("bbq machine in colombo", "van for ella trip") into the
 * best page to open — a canonical category × district page whenever possible,
 * so searchers land on the same pages Google ranks. Rules handle most queries;
 * the AI model is only asked when they find nothing (see lib/search.ts).
 */

/** AI calls allowed per visitor per minute; over it, rules-only answers. */
const AI_PER_MINUTE = 20;

/** Compares only the origin, so a trailing slash or a path cannot break it. */
function sameOrigin(value: string, expected: string): boolean {
  if (!value) return false;
  try {
    return new URL(value).origin === expected;
  } catch {
    return false;
  }
}

const SLUG = /^[a-z0-9-]{0,60}$/;

export async function POST(req: NextRequest) {
  const ip = ipFromHeaders(req.headers);

  // CSRF: only our own pages may call this (it can spend AI credits).
  const expected = new URL(SITE_URL).origin;
  const fromUs =
    sameOrigin(req.headers.get("origin") || "", expected) ||
    sameOrigin(req.headers.get("referer") || "", expected) ||
    sameOrigin(req.headers.get("origin") || "", req.nextUrl.origin);
  if (!fromUs) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json().catch(() => null);
  const query = typeof body?.query === "string" ? body.query.slice(0, 160) : "";
  const district = typeof body?.district === "string" && SLUG.test(body.district) ? body.district : "";
  const section = typeof body?.section === "string" && SLUG.test(body.section) ? body.section : "";
  const districtPicked = body?.districtPicked === true;
  if (!query.trim() && !district && !section) {
    return NextResponse.json({ error: "Query required" }, { status: 400 });
  }

  // Over the limit: still answer, just without the AI step. Checked only when
  // the AI is actually needed, so plain searches spend nothing on it.
  const ai = async () => (await rateLimit(`ai:ip:${hashIp(ip)}`, AI_PER_MINUTE, 60)).ok;
  try {
    const intent = await understand({ query, district, section, districtPicked }, { ai });
    const url = urlFor(intent);
    if (query.trim()) logSearch(query, intent, url, hashIp(ip));
    return NextResponse.json({ url }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("Search API error:", err instanceof Error ? err.message : err);
    const p = new URLSearchParams({ q: query.trim() });
    const url = `/search?${p.toString()}`;
    if (query.trim()) logSearch(query, null, url, hashIp(ip));
    return NextResponse.json({ url });
  }
}
