"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Icon from "@/components/site/Icon";
import { Spinner } from "@/components/site/forms";
import { deleteListing, setPaused } from "./actions";
import { deleteItem, setItemPaused } from "./items/actions";
import type { OwnerListing } from "@/lib/server/owner";

const STATUS: Record<OwnerListing["status"], { label: string; tone: string }> = {
  active: { label: "Live", tone: "bg-[#dcfce7] text-[#166534]" },
  paused: { label: "Paused", tone: "bg-sunken text-ink-2" },
  pending_review: { label: "In review", tone: "bg-[#fef3c7] text-[#92400e]" },
  rejected: { label: "Not approved", tone: "bg-accent-soft text-accent-ink" },
};

function left(ts: string | null) {
  if (!ts) return null;
  const ms = new Date(ts).getTime() - Date.now();
  if (ms <= 0) return null;
  const h = Math.floor(ms / 3_600_000);
  return h < 24 ? `${Math.max(h, 1)}h` : `${Math.floor(h / 24)}d`;
}

/**
 * One of the owner's ads: photo, status, title, place and price. "Edit" is
 * the one obvious action; everything else lives in the ⋮ menu so phones get
 * a clean row instead of a wrap of small buttons. Delete always confirms.
 */
export default function ListingRow({ listing: l }: { listing: OwnerListing }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [menu, setMenu] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");
  const menuRef = useRef<HTMLDivElement>(null);

  const s = STATUS[l.status];
  const isItem = l.kind === "item";
  const editHref = isItem ? `/dashboard/items/${l.id}` : `/dashboard/listings/${l.id}`;
  const pause = isItem ? setItemPaused : setPaused;
  const remove = isItem ? deleteItem : deleteListing;
  const featured = left(l.featuredUntil);
  const bumped = left(l.bumpedUntil);
  const canToggle = l.status === "active" || l.status === "paused";
  const boostHref = `/dashboard/listings/${l.id}/boost`;

  // Close the menu on outside tap or Escape.
  useEffect(() => {
    if (!menu) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !menuRef.current?.contains(e.target as Node)) setMenu(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    // Phones: the page behind the sheet shouldn't scroll while it's open.
    const sheet = window.matchMedia("(max-width: 639px)").matches;
    const prev = document.body.style.overflow;
    if (sheet) document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
      if (sheet) document.body.style.overflow = prev;
    };
  }, [menu]);

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    start(async () => {
      setError("");
      setMenu(false);
      const r = await fn();
      if (!r.ok) setError(r.error ?? "Something went wrong.");
      setConfirming(false);
      router.refresh();
    });

  const itemBase = "flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-[16px] font-medium transition sm:py-2.5 sm:text-[15px]";
  const item = `${itemBase} text-ink hover:bg-sunken`;

  return (
    <article className="card flex flex-col gap-3 p-3 sm:p-4">
      <div className="flex items-center gap-3 sm:gap-4">
        <Link href={editHref} className="relative size-[72px] shrink-0 overflow-hidden rounded-2xl bg-sunken sm:h-20 sm:w-24">
          {l.image ? (
            <Image src={l.image} alt="" fill sizes="96px" className="object-cover" />
          ) : (
            <span className="flex h-full items-center justify-center text-ink-2">
              <Icon name="camera" size={22} />
            </span>
          )}
        </Link>

        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${s.tone}`}>{s.label}</span>
            {featured && <span className="rounded-full bg-ink px-2 py-0.5 text-[11px] font-bold text-white">Featured · {featured}</span>}
            {bumped && <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-bold text-accent-ink">Boosted · {bumped}</span>}
            {l.label && <span className="hidden rounded-full bg-[#ede9fe] px-2 py-0.5 text-[11px] font-semibold text-[#5b21b6] min-[400px]:inline">{l.label}</span>}
          </div>
          <Link href={editHref} className="truncate text-[16px] font-semibold tracking-[-0.01em] hover:text-accent-ink">
            {l.title}
          </Link>
          <p className="flex items-center gap-1 text-[13px] text-ink-2">
            <Icon name="pin" size={13} stroke={2} className="shrink-0" />
            <span className="truncate">
              {l.district || "Sri Lanka"} · {l.dailyRate ? `Rs ${l.dailyRate.toLocaleString("en-LK")}/${l.priceUnit ?? "day"}` : "No price"}
            </span>
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2 self-start sm:self-center">
          {l.status === "active" && (
            <Link href={boostHref} className="btn btn-primary btn-sm hidden sm:inline-flex">
              <Icon name="sparkle" size={15} stroke={2.2} /> Boost
            </Link>
          )}
          <Link href={editHref} className="btn btn-quiet btn-sm hidden sm:inline-flex">
            <Icon name="edit" size={15} stroke={2} /> Edit
          </Link>
          <div ref={menuRef} className="relative">
            <button
              type="button"
              aria-label={`More actions for ${l.title}`}
              aria-haspopup="menu"
              aria-expanded={menu}
              onClick={() => setMenu((v) => !v)}
              className="flex size-10 items-center justify-center rounded-full text-ink-2 ring-1 ring-line transition hover:bg-sunken hover:text-ink"
            >
              {pending ? <Spinner /> : <Icon name="more" size={20} stroke={3} />}
            </button>
            {menu && (
              <>
              {/* Phones: a bottom sheet above the tab bar; larger screens: a dropdown.
                  Tapping the dimmed background (tab bar included) closes it. */}
              <div aria-hidden="true" onClick={() => setMenu(false)} className="fixed inset-0 z-[45] bg-slate-900/30 [animation:overlay-in_.18s_ease-out] sm:hidden" />
              <div
                role="menu"
                className="fixed inset-x-3 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-50 rounded-3xl bg-surface p-2 shadow-[var(--shadow-float)] ring-1 ring-line [animation:card-in_.18s_ease-out] sm:absolute sm:inset-x-auto sm:top-12 sm:right-0 sm:bottom-auto sm:w-56 sm:rounded-2xl sm:p-1.5"
              >
                <div className="flex items-center gap-2 pb-1 pl-3 sm:hidden">
                  <p className="min-w-0 flex-1 truncate text-[13px] font-semibold text-ink-2">{l.title}</p>
                  <button
                    type="button"
                    aria-label="Close"
                    onClick={() => setMenu(false)}
                    className="flex size-10 shrink-0 items-center justify-center rounded-full bg-sunken text-ink-2 transition hover:text-ink"
                  >
                    <Icon name="close" size={18} stroke={2.4} />
                  </button>
                </div>
                <Link role="menuitem" href={editHref} className={item}>
                  <Icon name="edit" size={18} stroke={2} className="text-ink-2" /> Edit ad
                </Link>
                {l.status === "active" && (
                  <Link role="menuitem" href={l.publicUrl} target="_blank" className={item}>
                    <Icon name="eye" size={18} stroke={2} className="text-ink-2" /> View as renters see it
                  </Link>
                )}
                {l.status === "active" && (
                  <Link role="menuitem" href={boostHref} className={item}>
                    <Icon name="sparkle" size={18} stroke={2} className="text-accent" /> Boost to the top
                  </Link>
                )}
                {canToggle && (
                  <button role="menuitem" type="button" onClick={() => run(() => pause(l.id, l.status === "active"))} className={item}>
                    <Icon name={l.status === "active" ? "pause" : "play"} size={18} stroke={2} className="text-ink-2" />
                    {l.status === "active" ? "Pause (hide for now)" : "Resume (show again)"}
                  </button>
                )}
                <div className="my-1 h-px bg-line" />
                <button
                  role="menuitem"
                  type="button"
                  onClick={() => {
                    setMenu(false);
                    setConfirming(true);
                  }}
                  className={`${itemBase} text-accent-ink hover:bg-accent-soft`}
                >
                  <Icon name="trash" size={18} stroke={2} /> Delete ad
                </button>
              </div>
              </>
            )}
          </div>
        </div>
      </div>

      {l.status === "active" && (
        <Link
          href={boostHref}
          className="flex h-11 items-center justify-center gap-2 rounded-2xl bg-accent-soft text-[15px] font-semibold text-accent-ink transition active:scale-[0.99] sm:hidden"
        >
          <Icon name="sparkle" size={17} stroke={2.2} /> Boost this ad — get more calls
        </Link>
      )}
      {l.typePending && l.status === "pending_review" && (
        <p className="rounded-xl bg-[#fef3c7]/60 px-3 py-2 text-[13px] text-[#92400e]">
          Your new item type is being checked — the ad goes live as soon as it’s approved.
        </p>
      )}
      {l.status === "rejected" && l.rejectReason && (
        <p className="rounded-xl bg-accent-soft px-3 py-2 text-[13px] text-accent-ink">{l.rejectReason}</p>
      )}
      {error && (
        <p role="alert" className="rounded-xl bg-accent-soft px-3 py-2 text-[13px] text-accent-ink">
          {error}
        </p>
      )}
      {confirming && (
        <div className="flex flex-col gap-2 rounded-2xl bg-accent-soft p-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[14px] font-medium text-accent-ink">Delete “{l.title}” for good? This can’t be undone.</p>
          <div className="flex gap-2">
            <button type="button" onClick={() => setConfirming(false)} className="btn btn-quiet btn-sm flex-1 sm:flex-none">
              Keep it
            </button>
            <button type="button" disabled={pending} onClick={() => run(() => remove(l.id))} className="btn btn-sm flex-1 bg-accent text-white sm:flex-none">
              {pending && <Spinner />} Delete
            </button>
          </div>
        </div>
      )}
    </article>
  );
}
