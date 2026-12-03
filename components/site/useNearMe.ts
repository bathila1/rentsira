"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

/**
 * "Near me" without leaving the page: ask for location, then load the
 * nearest results. `busy` stays true from the tap until the results page has
 * rendered (router.push inside a transition), so an overlay can cover the gap.
 */
export function useNearMe(section = "") {
  const router = useRouter();
  const [locating, setLocating] = useState(false);
  const [navigating, start] = useTransition();
  const [error, setError] = useState("");

  function locate() {
    setError("");
    if (!navigator.geolocation) return setError("Location isn’t available on this device. Pick a district instead.");
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        // Rounded to ~1 km: enough to rank by distance, no more.
        const params = new URLSearchParams({ near: `${p.coords.latitude.toFixed(2)},${p.coords.longitude.toFixed(2)}` });
        if (section) params.set("section", section);
        setLocating(false);
        start(() => router.push(`/search?${params.toString()}`));
      },
      (err) => {
        setLocating(false);
        setError(
          err.code === err.PERMISSION_DENIED
            ? "Location is blocked. Allow it in your browser settings, or pick a district."
            : "Couldn’t get your location. Try again, or pick a district.",
        );
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 },
    );
  }

  return { locate, locating, navigating, busy: locating || navigating, error, clearError: () => setError("") };
}
