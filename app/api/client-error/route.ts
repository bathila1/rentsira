import { NextResponse } from "next/server";
import { recordError, reportingOn } from "@/lib/server/error-core";
import { rateLimit } from "@/lib/server/ratelimit";
import { hashIp, ipFromHeaders, isSameOrigin } from "@/lib/server/request";
import { getUser } from "@/lib/server/auth";

/**
 * POST /api/client-error — a visitor's browser reports a problem it hit
 * (a crashed screen, a script error). Logged in Admin → Errors; new problems
 * alert the admins' phones.
 *
 * Only from our own pages, small, rate-limited per device, and every field
 * checked, so it can't be used to flood the log or the admin's phone.
 */
const MAX_BYTES = 8_000;
const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : undefined);

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return new NextResponse(null, { status: 403 });
  const ipHash = hashIp(ipFromHeaders(request.headers));
  const limit = await rateLimit(`client-error:ip:${ipHash}`, 20, 60 * 60);
  if (!limit.ok) return new NextResponse(null, { status: 429 });

  const text = await request.text();
  if (text.length > MAX_BYTES) return new NextResponse(null, { status: 413 });
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(text);
  } catch {
    return new NextResponse(null, { status: 400 });
  }
  const message = str(body.message, 500);
  if (!message) return new NextResponse(null, { status: 400 });
  if (!reportingOn()) return new NextResponse(null, { status: 204 });

  let userId: string | null = null;
  try {
    userId = (await getUser())?.id ?? null;
  } catch {}

  await recordError({
    source: "browser",
    kind: str(body.kind, 40) ?? "error",
    message,
    stack: str(body.stack, 4000),
    path: str(body.path, 300),
    digest: str(body.digest, 100),
    userAgent: request.headers.get("user-agent")?.slice(0, 300),
    userId,
  });
  return new NextResponse(null, { status: 204 });
}
