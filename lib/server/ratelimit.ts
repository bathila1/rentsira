import "server-only";

/**
 * Fixed-window rate limiter, shared across all serverless instances through
 * Upstash Redis (REST), with a local fallback so the site never depends on it.
 *
 * Used only where abuse costs something: sign-in guessing, sign-ups, reset
 * and contact emails, SMS codes and AI search calls. Never on page views.
 *
 * Built to spend as little of the free plan as possible and to fail safe:
 *  - one Redis command per check (a tiny Lua script: INCR + EXPIRE together);
 *  - a 1.5 s timeout, so a slow Redis never slows a sign-in;
 *  - if Upstash errors, times out or the monthly quota is used up, the
 *    limiter switches to per-instance memory for 60 s (a "circuit breaker")
 *    instead of waiting on it again — the site keeps working and still limits.
 *
 * Env: UPSTASH_REDIS_REST_URL/TOKEN (Upstash console) or KV_REST_API_URL/TOKEN
 * (Vercel's Upstash integration). Without either, memory only (fine for dev).
 */

type Result = { ok: boolean; remaining: number; retryAfter: number };

const URL_ = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;

const TIMEOUT_MS = 1500;
const BREAKER_MS = 60_000;
let redisDownUntil = 0;

// INCR, and set the expiry only when the key is new: one command, atomic.
const SCRIPT = "local c=redis.call('INCR',KEYS[1]) if c==1 then redis.call('EXPIRE',KEYS[1],ARGV[1]) end return c";

async function redisCount(key: string, ttl: number): Promise<number | null> {
  if (!URL_ || !TOKEN || Date.now() < redisDownUntil) return null;
  try {
    const res = await fetch(URL_, {
      method: "POST",
      headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify(["EVAL", SCRIPT, "1", key, String(ttl)]),
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const data = (await res.json().catch(() => null)) as { result?: unknown; error?: string } | null;
    if (!res.ok || typeof data?.result !== "number") throw new Error(data?.error || `HTTP ${res.status}`);
    return data.result;
  } catch (err) {
    redisDownUntil = Date.now() + BREAKER_MS;
    console.error("rate limiter: Upstash unavailable, using memory for 60s:", (err as Error).message);
    return null;
  }
}

const memory = new Map<string, { count: number; resetAt: number }>();

function memoryCount(key: string, resetAt: number, now: number): number {
  const entry = memory.get(key) ?? { count: 0, resetAt };
  entry.count += 1;
  memory.set(key, entry);
  if (memory.size > 5000) {
    for (const [k, v] of memory) if (v.resetAt < now) memory.delete(k);
  }
  return entry.count;
}

export async function rateLimit(key: string, limit: number, windowSeconds: number): Promise<Result> {
  const now = Date.now();
  const windowId = Math.floor(now / (windowSeconds * 1000));
  const fullKey = `rl:${key}:${windowId}`;
  const resetAt = (windowId + 1) * windowSeconds * 1000;
  const retryAfter = Math.ceil((resetAt - now) / 1000);

  const count = (await redisCount(fullKey, windowSeconds + 5)) ?? memoryCount(fullKey, resetAt, now);
  return { ok: count <= limit, remaining: Math.max(limit - count, 0), retryAfter };
}

export function tooManyMessage(retryAfter: number) {
  const mins = Math.ceil(retryAfter / 60);
  return mins > 1 ? `Too many attempts. Try again in ${mins} minutes.` : "Too many attempts. Try again in a minute.";
}
