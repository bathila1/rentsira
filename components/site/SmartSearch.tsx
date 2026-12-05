"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import Icon from "./Icon";
import LoadingOverlay from "./LoadingOverlay";
import { useNearMe } from "./useNearMe";
import { DISTRICTS } from "@/lib/catalog";

const DEFAULT_EXAMPLES = [
  "Van for a trip to Ella",
  "BBQ machine in Colombo",
  "Tent for camping in Kandy",
  "JBL speaker for a party",
  "Wedding car in Gampaha",
  "Projector for an event",
];

/**
 * The one search box. Type what you need in plain words ("tent in kandy this
 * weekend") and it takes you straight to the right page.
 *
 * Without JavaScript it is an ordinary GET form to /search, which runs the
 * same parser on the server — so it works on the slowest phone, and every
 * result is a real, shareable URL.
 */
export default function SmartSearch({
  section = "",
  examples = DEFAULT_EXAMPLES,
  autoFocus = false,
  district: initialDistrict = "",
  query: initialQuery = "",
  size = "lg",
  filters = true,
}: {
  section?: string;
  /** What was searched, shown in the box (the search results page). */
  query?: string;
  examples?: readonly string[];
  autoFocus?: boolean;
  district?: string;
  size?: "lg" | "md";
  /** District picker + Near me under the box. Off where the page has its own. */
  filters?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  // Refining a search replaces the history entry, so Back leaves search
  // instead of stepping through every filter change.
  const go = (url: string) => (pathname === "/search" ? router.replace(url) : router.push(url));
  const [q, setQ] = useState(initialQuery);
  const [district, setDistrict] = useState(initialDistrict);
  // Chosen in the picker (not just the page's district): it beats a place
  // named in the text.
  const [picked, setPicked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState(0);
  const [focused, setFocused] = useState(false);
  const near = useNearMe(section);
  const [navigating, startNav] = useTransition();
  const input = useRef<HTMLInputElement>(null);

  // Rotate the example placeholder while the box is empty and idle.
  useEffect(() => {
    if (focused || q) return;
    const t = setInterval(() => setHint((h) => (h + 1) % examples.length), 2600);
    return () => clearInterval(t);
  }, [focused, q, examples.length]);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const query = q.trim();
    if (!query && !district && !section) {
      input.current?.focus();
      return;
    }
    void run(query, district, picked);
  }

  async function run(query: string, district: string, districtPicked: boolean) {
    setBusy(true);
    try {
      const res = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, district, section, districtPicked }),
      });
      const data = (await res.json().catch(() => null)) as { url?: string } | null;
      if (res.ok && data?.url && data.url.startsWith("/")) {
        startNav(() => go(data.url!));
        return;
      }
    } catch {
      // Fall through to the plain search page.
    } finally {
      setBusy(false);
    }
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (district) params.set("district", district);
    if (section) params.set("section", section);
    startNav(() => go(`/search?${params.toString()}`));
  }

  const big = size === "lg";

  return (
    <form action="/search" method="get" role="search" onSubmit={submit} className="flex w-full flex-col gap-2.5">
      {section && <input type="hidden" name="section" value={section} />}
      <div
        className={`card flex items-center gap-2 p-1.5 pl-4 transition focus-within:ring-2 focus-within:ring-accent ${big ? "rounded-[26px] sm:p-2 sm:pl-6" : "rounded-[22px]"}`}
        style={{ boxShadow: "var(--shadow-float)" }}
      >
        <Icon name="sparkle" size={big ? 22 : 20} stroke={2} className="shrink-0 text-accent" />
        <label className="min-w-0 flex-1">
          <span className="sr-only">What do you want to rent?</span>
          <input
            ref={input}
            name="q"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            autoFocus={autoFocus}
            maxLength={160}
            enterKeyHint="search"
            autoComplete="off"
            placeholder={examples[hint]}
            className={`w-full bg-transparent font-medium text-ink outline-none placeholder:text-ink-2/80 ${big ? "h-12 text-[17px] sm:h-14 sm:text-[19px]" : "h-11 text-[16px]"}`}
          />
        </label>
        <button
          type="submit"
          disabled={busy}
          aria-label="Search"
          className={`btn btn-primary shrink-0 px-0 ${big ? "size-12 sm:h-14 sm:w-auto sm:px-7" : "size-11"}`}
        >
          {busy ? (
            <span className="size-5 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />
          ) : (
            <Icon name="search" size={20} stroke={2.4} />
          )}
          {big && <span className="hidden sm:inline">Search</span>}
        </button>
      </div>

      {filters && <div className="flex items-center gap-2 px-1">
        <label className="relative inline-flex">
          <span className="sr-only">District</span>
          <Icon name="pin" size={15} stroke={2.2} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-accent" />
          <select
            name="district"
            value={district}
            onChange={(e) => {
              // Picking a place searches straight away, with whatever is typed.
              const value = e.target.value;
              setDistrict(value);
              setPicked(true);
              if (q.trim() || value || section) void run(q.trim(), value, true);
            }}
            className="chip h-9 cursor-pointer appearance-none pr-8 pl-8 text-[14px]"
          >
            <option value="">All Sri Lanka</option>
            {DISTRICTS.map((d) => (
              <option key={d.slug} value={d.slug}>{d.name}</option>
            ))}
          </select>
          <Icon name="chevronDown" size={13} stroke={2.4} className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-ink-2" />
        </label>
        <button type="button" onClick={near.locate} disabled={near.busy} className="chip h-9 text-[14px]">
          <Icon name="near" size={15} stroke={2.2} className="text-accent" />
          Near me
        </button>
        {/* <span className="truncate text-[13px] text-ink-2">Type it like you’d say it — we’ll find it.</span> */}
      </div>}
      {!filters && district && <input type="hidden" name="district" value={district} />}
      {near.error && <p role="alert" className="px-1 text-[13px] text-accent-ink">{near.error}</p>}
      <LoadingOverlay open={near.busy} icon="near" title="Finding rentals near you" detail={near.locating ? "Getting your location…" : "Sorting by distance…"} />
      <LoadingOverlay open={busy || navigating} title="Finding the best matches" detail={q.trim() ? `“${q.trim().slice(0, 40)}”` : undefined} />
    </form>
  );
}
