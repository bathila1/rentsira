"use client";

import { useEffect, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";
import type { Map as LeafletMap } from "leaflet";
import Icon from "./Icon";

export type LatLng = { lat: number; lng: number } | null;

const SRI_LANKA = { lat: 7.87, lng: 80.77, zoom: 7 };
const round = (n: number) => Math.round(n * 1e4) / 1e4; // ~11 m

/**
 * Pick the exact spot without fiddling: the pin stays fixed in the middle and
 * you move the map under it (works the same with a finger or a mouse), or tap
 * "Use my current location". Mouse-wheel never hijacks page scrolling.
 */
export default function LocationPicker({
  value,
  onChange,
  center,
}: {
  value: LatLng;
  onChange: (v: LatLng) => void;
  /** Where to open when nothing is set yet (e.g. the chosen district). */
  center?: { lat: number; lng: number } | null;
}) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const set = useRef(onChange);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState("");

  useEffect(() => {
    set.current = onChange;
  }, [onChange]);

  // Create the map once (Leaflet needs the browser, so it's loaded here).
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !box.current || map.current) return;
      const start = value ?? center ?? SRI_LANKA;
      const m = L.map(box.current, {
        center: [start.lat, start.lng],
        zoom: value ? 16 : center ? 12 : SRI_LANKA.zoom,
        scrollWheelZoom: false,
        attributionControl: false,
        zoomControl: true,
      });
      // Required OpenStreetMap credit, top-right so it never sits under the button.
      L.control.attribution({ position: "topright", prefix: false }).addTo(m);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: "© OpenStreetMap",
      }).addTo(m);
      // Only a move the person made counts as choosing a spot.
      m.on("dragend zoomend", (e) => {
        if ((e as { hard?: boolean }).hard) return;
        if (!m.getContainer().dataset.programmatic) {
          const c = m.getCenter();
          set.current({ lat: round(c.lat), lng: round(c.lng) });
        }
      });
      map.current = m;
    })();
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Choosing a district re-centres the map while no pin is set.
  useEffect(() => {
    if (!value && center && map.current) moveTo(center.lat, center.lng, 12);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [center?.lat, center?.lng]);

  function moveTo(lat: number, lng: number, zoom: number) {
    const m = map.current;
    if (!m) return;
    m.getContainer().dataset.programmatic = "1";
    m.setView([lat, lng], zoom, { animate: true });
    m.once("moveend", () => delete m.getContainer().dataset.programmatic);
  }

  function useMyLocation() {
    setGeoError("");
    if (!navigator.geolocation) return setGeoError("Location isn’t available on this device — move the map instead.");
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setLocating(false);
        const v = { lat: round(p.coords.latitude), lng: round(p.coords.longitude) };
        onChange(v);
        moveTo(v.lat, v.lng, 17);
      },
      (err) => {
        setLocating(false);
        setGeoError(
          err.code === err.PERMISSION_DENIED
            ? "Location is blocked for this site. Allow it in your browser, or move the map to the spot."
            : "Couldn’t get your location. Move the map to the spot instead.",
        );
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 },
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="relative overflow-hidden rounded-2xl ring-1 ring-line-strong">
        <div ref={box} className="h-64 w-full bg-sunken sm:h-72" aria-label="Map — move it to put the pin on the exact spot" />
        {/* The pin: fixed in the middle, its tip on the chosen point. */}
        <div className="pointer-events-none absolute top-1/2 left-1/2 z-[500] -translate-x-1/2 -translate-y-full">
          <svg width="36" height="44" viewBox="0 0 36 44" className={value ? "" : "opacity-80"} aria-hidden="true">
            <path d="M18 43s15-14.5 15-26A15 15 0 0 0 3 17c0 11.5 15 26 15 26z" fill="var(--accent)" stroke="#fff" strokeWidth="2.5" />
            <circle cx="18" cy="17" r="5.5" fill="#fff" />
          </svg>
        </div>
        <button
          type="button"
          onClick={useMyLocation}
          disabled={locating}
          className="absolute right-2 bottom-2 z-[500] flex h-10 items-center gap-1.5 rounded-full bg-surface px-3.5 text-[14px] font-semibold text-ink shadow-[var(--shadow-float)] ring-1 ring-line-strong active:scale-95"
        >
          {locating ? (
            <span className="size-4 animate-spin rounded-full border-2 border-accent/25 border-t-accent" aria-hidden="true" />
          ) : (
            <Icon name="near" size={16} stroke={2.2} className="text-accent" />
          )}
          Use my current location
        </button>
      </div>
      <div className="flex items-center justify-between gap-3 text-[13px]">
        {value ? (
          <>
            <span className="flex items-center gap-1.5 font-medium text-ink">
              <Icon name="check" size={15} stroke={2.6} className="text-[#16a34a]" /> Pin set
            </span>
            <button type="button" onClick={() => onChange(null)} className="font-semibold text-ink-2 underline underline-offset-2 hover:text-ink">
              Remove pin
            </button>
          </>
        ) : (
          <span className="text-ink-2">Move the map so the pin sits on the spot — or use your current location. Optional.</span>
        )}
      </div>
      {geoError && <p role="alert" className="text-[13px] text-accent-ink">{geoError}</p>}
      <p className="text-[12px] text-ink-2">Renters only see the approximate area. You share the exact place when they call.</p>
    </div>
  );
}
