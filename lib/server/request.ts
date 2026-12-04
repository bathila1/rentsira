import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";

/**
 * The visitor's IP, for rate limits — so it must be one the visitor cannot
 * fake. Vercel sets x-vercel-forwarded-for / x-real-ip itself and overwrites
 * anything the client sends. cf-connecting-ip is only trusted when the site
 * really sits behind Cloudflare's proxy (TRUST_CLOUDFLARE_IP=true): without
 * that proxy anyone can send the header and get a fresh limit per request.
 */
export function ipFromHeaders(h: Headers): string {
  const cf = process.env.TRUST_CLOUDFLARE_IP === "true" ? h.get("cf-connecting-ip") : null;
  return (
    cf ||
    h.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ||
    h.get("x-real-ip") ||
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown"
  );
}

export async function clientIp(): Promise<string> {
  return ipFromHeaders(await headers());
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
