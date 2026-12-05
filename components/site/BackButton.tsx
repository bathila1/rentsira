"use client";

import { usePathname } from "next/navigation";
import Icon from "./Icon";
import { useSafeBack, useTrackHistory } from "./history";

/**
 * Header back button for every page except home — iPhones (and the site
 * saved to the home screen) have no back button of their own.
 *
 * Goes back when the previous page was on renta.lk. Someone who landed here
 * straight from Google or a shared link goes to the home page instead of
 * leaving the site.
 */
export default function BackButton() {
  const pathname = usePathname() ?? "/";
  useTrackHistory();
  const back = useSafeBack("/");

  if (pathname === "/") return null;

  return (
    <button
      type="button"
      aria-label="Back"
      onClick={back}
      className="-ml-2 flex size-10 items-center justify-center rounded-full text-ink transition hover:bg-sunken active:scale-95"
    >
      <Icon name="back" size={22} stroke={2.4} />
    </button>
  );
}
