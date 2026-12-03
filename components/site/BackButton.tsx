"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import Icon from "./Icon";

const KEY = "renta:inapp";

/**
 * Header back button for every page except home — iPhones (and the site
 * saved to the home screen) have no back button of their own.
 *
 * Goes back in history when the previous page was on renta.lk; when someone
 * landed here straight from Google or a shared link, it goes up one level
 * instead (/tent-rent/kandy → /tent-rent) rather than leaving the site.
 */
export default function BackButton() {
  const router = useRouter();
  const pathname = usePathname() ?? "/";

  // Count in-app page views for this tab.
  useEffect(() => {
    const n = Number(sessionStorage.getItem(KEY) || "0");
    sessionStorage.setItem(KEY, String(n + 1));
  }, [pathname]);

  if (pathname === "/") return null;

  return (
    <button
      type="button"
      aria-label="Back"
      onClick={() => {
        if (Number(sessionStorage.getItem(KEY) || "0") > 1 && window.history.length > 1) {
          router.back();
        } else {
          const parts = pathname.split("/").filter(Boolean);
          router.push(parts.length > 1 ? `/${parts.slice(0, -1).join("/")}` : "/");
        }
      }}
      className="-ml-2 flex size-10 items-center justify-center rounded-full text-ink transition hover:bg-sunken active:scale-95"
    >
      <Icon name="back" size={22} stroke={2.4} />
    </button>
  );
}
