import "server-only";
import { after } from "next/server";
import { recordError, reportingOn } from "./error-core";

/**
 * For problems handled gracefully — the visitor sees a polite message — but
 * that still mean something is broken: an SMS that couldn't be sent, a
 * sign-in that couldn't start, listings that couldn't load. Logged in
 * Admin → Errors (new ones alert the admin's phone) after the response is
 * sent, so the visitor is never slowed down.
 */
export function reportProblem(message: string, kind: string, extra: { path?: string; stack?: string } = {}) {
  if (!reportingOn()) return;
  const run = () => recordError({ source: "server", kind, message, ...extra });
  try {
    after(run);
  } catch {
    void run();
  }
}
