import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { sendToAdmins } from "./push-core";

/**
 * Records problems real visitors hit (server crashes and browser errors) in
 * the error_log table and alerts the admins' phones about new ones — see
 * supabase/migrations/20261212_error_log.sql for when an alert is sent.
 *
 * Runs from instrumentation.ts too, so it doesn't use "server-only" modules.
 * It never throws: reporting a problem must never cause another one.
 *
 * Private details are removed before anything is stored: no query strings,
 * customer confirmation tokens are masked, emails and phone numbers in
 * messages are blanked.
 */

export type ErrorReport = {
  source: "server" | "browser";
  kind?: string;
  message: string;
  stack?: string;
  path?: string;
  route?: string;
  digest?: string;
  userAgent?: string;
  userId?: string | null;
};

/** Things that look like errors but aren't problems to fix. */
const IGNORE = [
  /NEXT_REDIRECT/,
  /NEXT_NOT_FOUND/,
  /NEXT_HTTP_ERROR_FALLBACK/,
  /DYNAMIC_SERVER_USAGE/,
  /^ResizeObserver loop/,
  /^Script error\.?$/,
  /chrome-extension:|moz-extension:|safari-extension:/,
];

const scrub = (s: string) =>
  s
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, "<email>")
    .replace(/(?:\+?94|0)7\d[\s-]?\d{3}[\s-]?\d{4}/g, "<phone>");

/** Path only, private bits masked: /confirm/abc… → /confirm/<token>. */
export function cleanPath(p: string | undefined) {
  if (!p) return undefined;
  let path = p;
  try {
    path = new URL(p, "https://renta.lk").pathname;
  } catch {}
  return path.replace(/^\/confirm\/[^/]+/, "/confirm/<token>").slice(0, 300);
}

/** Same problem → same fingerprint, even with different ids, numbers or ads. */
function fingerprint(r: ErrorReport, path?: string) {
  const norm = (s = "") =>
    s
      .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, "<id>")
      .replace(/\d+/g, "<n>")
      .slice(0, 300);
  const where = r.route || (path ?? "").replace(/\/[^/]*<id>[^/]*/g, "/<id>");
  return createHash("sha256").update(`${r.source}|${r.kind ?? ""}|${norm(r.message)}|${norm(where)}`).digest("hex").slice(0, 40);
}

export async function recordError(r: ErrorReport): Promise<void> {
  try {
    const message = scrub(String(r.message || "Unknown error")).slice(0, 500);
    if (IGNORE.some((re) => re.test(message) || (r.stack && re.test(r.stack)))) return;
    const path = cleanPath(r.path);
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    console.error(`[${r.source} error] ${message} @ ${path ?? r.route ?? "?"}`);
    if (!url || !key) return;

    const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: notify, error } = await db.rpc("log_error", {
      p_fingerprint: fingerprint(r, path),
      p_source: r.source,
      p_kind: r.kind?.slice(0, 40) ?? null,
      p_message: message,
      p_stack: r.stack ? scrub(r.stack).slice(0, 4000) : null,
      p_path: path ?? null,
      p_route: r.route?.slice(0, 200) ?? null,
      p_digest: r.digest?.slice(0, 100) ?? null,
      p_user_agent: r.userAgent?.slice(0, 300) ?? null,
      p_user_id: r.userId ?? null,
    });
    // Table not created yet (migration not run): the console line above is all.
    if (error) return;
    if (notify) {
      await sendToAdmins({
        title: r.source === "browser" ? "⚠️ Error on a visitor’s phone" : "⚠️ Server error on renta.lk",
        body: `${message.slice(0, 120)}${path ? ` · ${path}` : ""}`,
        url: "/admin/errors",
        tag: "error",
      });
    }
  } catch (e) {
    console.error("error reporting failed:", (e as Error)?.message);
  }
}

/** Reporting is on in production; set ERROR_REPORTING=1 to try it locally. */
export const reportingOn = () => process.env.NODE_ENV === "production" || process.env.ERROR_REPORTING === "1";
