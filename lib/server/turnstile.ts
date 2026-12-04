import "server-only";

/**
 * Cloudflare Turnstile check (free, privacy-friendly CAPTCHA).
 * Active once the secret (CLOUDFLARE_TURNSTILE_SECRET_KEY or TURNSTILE_SECRET_KEY)
 * and the site key (CLOUDFLARE_TURNSTILE_SITE_KEY) are set;
 * until then rate limits are the only bot defence on public forms.
 */
export async function verifyTurnstile(token: string | null | undefined, ip: string): Promise<boolean> {
  const secret = process.env.CLOUDFLARE_TURNSTILE_SECRET_KEY || process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true;
  if (!token || token.length > 2048) return false;

  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret, response: token, remoteip: ip }),
      cache: "no-store",
    });
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch {
    return false;
  }
}
