import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";

/**
 * The visitor's IP. Behind Cloudflare the real address is in
 * cf-connecting-ip; on Vercel alone it is the first x-forwarded-for entry.
 */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return (
    h.get("cf-connecting-ip") ||
    h.get("x-real-ip") ||
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown"
  );
}

/** IPs are stored hashed, never raw: enough to spot abuse, useless if leaked. */
export function hashIp(ip: string): string {
  const salt = process.env.IP_HASH_SALT || process.env.SUPABASE_SERVICE_ROLE_KEY || "renta";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}

const SITE_ORIGINS = new Set(
  [process.env.NEXT_PUBLIC_SITE_URL, "https://renta.lk", "https://www.renta.lk"]
    .filter(Boolean)
    .map((u) => new URL(u as string).origin),
);

/**
 * CSRF check for route handlers that change state. Server Actions get the
 * same protection from Next.js automatically; plain route handlers do not.
 */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  if (SITE_ORIGINS.has(origin)) return true;
  return process.env.NODE_ENV !== "production" && /^http:\/\/localhost(:\d+)?$/.test(origin);
}
