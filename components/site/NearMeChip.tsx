"use client";

import Icon from "./Icon";
import LoadingOverlay from "./LoadingOverlay";
import { useNearMe } from "./useNearMe";

/** "Near me" as a chip, for the start of a chip row (portal and city pages). */
export default function NearMeChip({ section = "" }: { section?: string }) {
  const near = useNearMe(section);
  return (
    <>
      <button type="button" onClick={near.locate} disabled={near.busy} className="chip">
        <Icon name="near" size={14} stroke={2.2} className="text-accent" /> Near me
      </button>
      <LoadingOverlay open={near.busy} icon="near" title="Finding rentals near you" detail={near.locating ? "Getting your location…" : "Sorting by distance…"} />
      {near.error && (
        <span role="alert" className="flex shrink-0 items-center text-[13px] text-accent-ink">
          {near.error}
        </span>
      )}
    </>
  );
}
