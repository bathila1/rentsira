import { NextRequest, NextResponse } from "next/server";
import { SITE_URL } from "@/utils/seo";
import { understand, urlFor } from "@/lib/search";

/**
 * POST /api/search  { query, district?, section? }  →  { url }
 *
 * Turns plain words ("bbq machine in colombo", "van for ella trip") into the
 * best page to open — a canonical category × district page whenever possible,
 * so searchers land on the same pages Google ranks. Rules handle most queries;
 * the AI model is only asked when they find nothing (see lib/search.ts).
 */

const WINDOW_MS = 60_000;
const MAX_REQUESTS = 20;
/** Hard cap on tracked IPs, so the limiter cannot be used to exhaust memory. */
const MAX_TRACKED_IPS = 10_000;
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);
  if (!entry || now > entry.resetAt) {
    // Prune opportunistically: timers don't survive on serverless runtimes.
    if (rateLimitMap.size > MAX_TRACKED_IPS) {
      for (const [k, v] of rateLimitMap) if (now > v.resetAt) rateLimitMap.delete(k);
    }
    rateLimitMap.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  if (entry.count >= MAX_REQUESTS) return true;
  entry.count++;
  return false;
}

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
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";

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
  if (!query.trim() && !district && !section) {
    return NextResponse.json({ error: "Query required" }, { status: 400 });
  }

  // Over the limit: still answer, just without the AI step.
  const ai = !isRateLimited(ip);
  try {
    const intent = await understand({ query, district, section }, { ai });
    return NextResponse.json(
      { url: urlFor(intent) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (err) {
    console.error("Search API error:", err instanceof Error ? err.message : err);
    const p = new URLSearchParams({ q: query.trim() });
    return NextResponse.json({ url: `/search?${p.toString()}` });
  }
}
