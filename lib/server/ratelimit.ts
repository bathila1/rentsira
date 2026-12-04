import "server-only";

/**
 * Fixed-window rate limiter.
 *
 * Production uses Upstash Redis over its REST API (set UPSTASH_REDIS_REST_URL
 * and UPSTASH_REDIS_REST_TOKEN), because serverless instances do not share
 * memory — an in-memory counter would reset on every cold start and be
 * trivially bypassed. Without those variables it falls back to memory, which
 * is fine for local development only.
 */

type Result = { ok: boolean; remaining: number; retryAfter: number };

const memory = new Map<string, { count: number; resetAt: number }>();

export async function rateLimit(key: string, limit: number, windowSeconds: number): Promise<Result> {
  const now = Date.now();
  const windowId = Math.floor(now / (windowSeconds * 1000));
  const redisKey = `rl:${key}:${windowId}`;
  const resetAt = (windowId + 1) * windowSeconds * 1000;
  const retryAfter = Math.ceil((resetAt - now) / 1000);

  // Upstash console names, or the names Vercel's Upstash integration adds.
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;

  if (url && token) {
    try {
      const res = await fetch(`${url}/pipeline`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify([
          ["INCR", redisKey],
          ["EXPIRE", redisKey, String(windowSeconds + 5)],
        ]),
        cache: "no-store",
      });
      const data = (await res.json()) as { result: number }[];
      const count = Number(data?.[0]?.result ?? 0);
      return { ok: count <= limit, remaining: Math.max(limit - count, 0), retryAfter };
    } catch (err) {
      // Fail closed for abuse-prone actions would lock everyone out during a
      // Redis blip; fail open but log, and let Cloudflare's edge limits cover.
      console.error("rate limiter unavailable:", (err as Error).message);
      return { ok: true, remaining: limit, retryAfter: 0 };
    }
  }

  if (process.env.NODE_ENV === "production" && memory.size === 0) {
    console.warn("Rate limiting is using in-memory storage. Set UPSTASH_REDIS_REST_URL/TOKEN.");
  }
  const entry = memory.get(redisKey) ?? { count: 0, resetAt };
  entry.count += 1;
  memory.set(redisKey, entry);
  if (memory.size > 5000) {
    for (const [k, v] of memory) if (v.resetAt < now) memory.delete(k);
  }
  return { ok: entry.count <= limit, remaining: Math.max(limit - entry.count, 0), retryAfter };
}

export function tooManyMessage(retryAfter: number) {
  const mins = Math.ceil(retryAfter / 60);
  return mins > 1 ? `Too many attempts. Try again in ${mins} minutes.` : "Too many attempts. Try again in a minute.";
}
