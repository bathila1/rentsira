"use client";

import { useEffect } from "react";
import { createClient } from "@/utils/supabase/client";

/**
 * Keeps signed-in people signed in: on any page visit (and when the tab comes
 * back into focus), quietly refresh the session in the browser. That re-saves
 * the auth cookie for another 400 days, so anyone who visits at least once a
 * year is never logged out.
 *
 * Costs nothing for visitors who aren't signed in (no Supabase cookie → no
 * call) and adds no server work to public pages, so they stay fast and cached.
 */
const HAS_SESSION = /(?:^|;\s*)sb-[^=]+-auth-token/;
const EVERY_MS = 6 * 60 * 60 * 1000; // at most every 6 hours

export default function SessionKeeper() {
  useEffect(() => {
    const keep = () => {
      if (!HAS_SESSION.test(document.cookie)) return;
      const last = Number(localStorage.getItem("renta:session-kept") || 0);
      if (Date.now() - last < EVERY_MS) return;
      localStorage.setItem("renta:session-kept", String(Date.now()));
      // getSession() refreshes an expired access token with the refresh token
      // and writes fresh cookies (400-day lifetime) through @supabase/ssr.
      createClient()
        .auth.getSession()
        .catch(() => {});
    };
    keep();
    const onVisible = () => document.visibilityState === "visible" && keep();
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);
  return null;
}
