"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Re-checks the order every few seconds while PayHere's notification arrives. */
export default function RefreshSoon() {
  const router = useRouter();
  useEffect(() => {
    let n = 0;
    const t = setInterval(() => {
      if (++n > 20) return clearInterval(t);
      router.refresh();
    }, 3000);
    return () => clearInterval(t);
  }, [router]);
  return null;
}
