"use client";

import { useSyncExternalStore } from "react";

/**
 * 🇱🇰 — only where the device can draw flag emoji. Windows can't (it shows
 * the letters "LK"), so it's left out there. Hidden during server render, so
 * Windows never sees a flash of "LK".
 */
const canShowFlag = () => !/Windows/i.test(navigator.userAgent);

export default function FlagLK({ className = "" }: { className?: string }) {
  const show = useSyncExternalStore(
    () => () => {},
    canShowFlag,
    () => false,
  );
  return show ? (
    <span className={className} role="img" aria-label="Sri Lanka flag">
      🇱🇰
    </span>
  ) : null;
}
