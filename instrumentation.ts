import type { Instrumentation } from "next";

/**
 * Every server error a visitor hits — a page that crashed, a failed form
 * action, an API route — is logged (Admin → Errors) and new ones alert the
 * admins' phones. See lib/server/error-core.ts.
 */
export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { recordError, reportingOn } = await import("./lib/server/error-core");
  if (!reportingOn()) return;

  const e = err as { message?: string; stack?: string; digest?: string } | null;
  const ua = request.headers["user-agent"];
  await recordError({
    source: "server",
    kind: context.routeType,
    message: e?.message ?? String(err),
    stack: e?.stack,
    digest: e?.digest,
    path: request.path,
    route: context.routePath,
    userAgent: Array.isArray(ua) ? ua[0] : ua,
  });
};
