"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import LoadingOverlay from "@/components/site/LoadingOverlay";
import { useNearMe } from "@/components/site/useNearMe";

/** Direct visits to /near (bookmarks, shared links): locate, then show results. */
export default function NearMe() {
  const near = useNearMe();
  const asked = useRef(false);

  useEffect(() => {
    if (asked.current) return;
    asked.current = true;
    near.locate();
  }, [near]);

  return (
    <div className="wrap flex flex-col items-center gap-3 pt-16 text-center">
      <LoadingOverlay open={!near.error} icon="near" title="Finding rentals near you" detail={near.locating ? "Getting your location…" : "Sorting by distance…"} />
      {near.error && (
        <>
          <p className="max-w-xs text-[15px] font-medium">{near.error}</p>
          <div className="flex gap-2">
            <button type="button" onClick={near.locate} className="btn btn-primary btn-sm">Try again</button>
            <Link href="/search" className="btn btn-quiet btn-sm">Pick a district</Link>
          </div>
        </>
      )}
    </div>
  );
}
