import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/** Routes that require a logged-in user. */
const PROTECTED_PREFIXES = ["/dashboard", "/admin"];

/** Routes a logged-in user should be bounced away from. */
const AUTH_PREFIXES = ["/login", "/register"];

export async function updateSession(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // ─── Maintenance Mode ───
  if (process.env.NEXT_PUBLIC_MAINTENANCE_MODE === "true") {
    if (pathname !== "/maintenance") {
      const url = request.nextUrl.clone();
      url.pathname = "/maintenance";
      url.search = "";
      return NextResponse.redirect(url);
    }
    return NextResponse.next({ request });
  }

  const isProtected = PROTECTED_PREFIXES.some((p) => pathname.startsWith(p));
  const isAuthPage = AUTH_PREFIXES.some((p) => pathname.startsWith(p));

  /**
   * Public pages skip Supabase entirely.
   *
   * Previously every request — homepage, listings, sitemap, images — built a
   * Supabase client and resolved a session before anything could render. None
   * of those pages branch on the user, so that work was pure latency on the
   * hottest paths on the site.
   *
   * The trade-off is that the auth cookie is no longer refreshed while a signed
   * in user browses public pages. That is fine: the refresh happens the moment
   * they touch /dashboard or /admin, which is the only place the session is used.
   */
  if (!isProtected && !isAuthPage) {
    return NextResponse.next({ request });
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  /**
   * getClaims(), not getSession().
   *
   * getSession() decodes whatever is in the cookie without checking the
   * signature, so a hand-crafted cookie satisfies it. getClaims() verifies the
   * signature (locally with the project's signing keys, or by asking the auth
   * server when the project uses a shared secret) and refreshes an expired
   * session, so it is as safe as getUser() and usually needs no round trip.
   */
  const { data: claims } = await supabase.auth.getClaims();
  const user = claims?.claims?.sub ? { id: claims.claims.sub } : null;

  if (!user && isProtected) {
    const url = request.nextUrl.clone();
    // Keep the query too, so "Post a free ad" from a tent page still has the
    // tent preselected after logging in. safeNext() only accepts same-site paths.
    // Most people reaching this are new, so they land on Create account (one
    // tap away from Sign in); admins go straight to Sign in.
    const next = pathname + request.nextUrl.search;
    url.pathname = pathname.startsWith("/admin") ? "/login" : "/register";
    url.search = "";
    url.searchParams.set("next", next.slice(0, 300));
    return NextResponse.redirect(url);
  }

  // Who is an admin is decided on the server from profiles.user_role, in the
  // /admin layout and again inside every admin action (lib/server/auth.ts).

  // Already signed in (sessions last until sign-out): skip the forms and go
  // where they were heading — a same-site path only, never another site.
  if (user && isAuthPage) {
    const url = request.nextUrl.clone();
    const next = request.nextUrl.searchParams.get("next") ?? "";
    const safe = next.startsWith("/") && !next.startsWith("//") && !next.includes("\\") && !next.startsWith("/login") && !next.startsWith("/register");
    const target = new URL(safe ? next : "/dashboard", request.nextUrl.origin);
    url.pathname = target.pathname;
    url.search = target.search;
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}
