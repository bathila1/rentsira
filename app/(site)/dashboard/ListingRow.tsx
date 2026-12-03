"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Icon from "@/components/site/Icon";
import { Spinner } from "@/components/site/forms";
import { deleteListing, setPaused } from "./actions";
import { deleteItem, setItemPaused } from "./items/actions";
import type { OwnerListing } from "@/lib/server/owner";

const STATUS: Record<OwnerListing["status"], { label: string; tone: string }> = {
  active: { label: "Live", tone: "bg-[#e9f8ef] text-[#146c38] dark:bg-[#0f2a1b] dark:text-[#6fdc9c]" },
  paused: { label: "Paused", tone: "bg-sunken text-ink-2" },
  pending_review: { label: "In review", tone: "bg-[#fff6e5] text-[#8a5a00] dark:bg-[#2a2010] dark:text-[#f0c060]" },
  rejected: { label: "Not approved", tone: "bg-accent-soft text-accent-ink" },
};

function left(ts: string | null) {
  if (!ts) return null;
  const ms = new Date(ts).getTime() - Date.now();
  if (ms <= 0) return null;
  const h = Math.floor(ms / 3_600_000);
  return h < 24 ? `${Math.max(h, 1)}h` : `${Math.floor(h / 24)}d`;
}

export default function ListingRow({ listing: l }: { listing: OwnerListing }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");
  const s = STATUS[l.status];
  const isItem = l.kind === "item";
  const editHref = isItem ? `/dashboard/items/${l.id}` : `/dashboard/listings/${l.id}`;
  const pause = isItem ? setItemPaused : setPaused;
  const remove = isItem ? deleteItem : deleteListing;
  const featured = left(l.featuredUntil);
  const bumped = left(l.bumpedUntil);

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    start(async () => {
      setError("");
      const r = await fn();
      if (!r.ok) setError(r.error ?? "Something went wrong.");
      router.refresh();
    });

  return (
    <article className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-4">
        <div className="relative size-20 shrink-0 overflow-hidden rounded-2xl bg-sunken sm:h-20 sm:w-28">
          {l.image ? <Image src={l.image} alt="" fill sizes="112px" className="object-cover" /> : null}
        </div>
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${s.tone}`}>{s.label}</span>
            {featured && <span className="rounded-full bg-ink px-2 py-0.5 text-[11px] font-semibold text-canvas">Featured · {featured}</span>}
            {bumped && <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-semibold text-accent-ink">Boosted · {bumped}</span>}
            {l.label && <span className="rounded-full bg-sunken px-2 py-0.5 text-[11px] font-semibold text-ink-2">{l.label}</span>}
          </div>
          <h3 className="truncate text-[16px] font-semibold">{l.title}</h3>
          <p className="text-[13px] text-ink-2">
            {l.district} · {l.dailyRate ? `Rs ${l.dailyRate.toLocaleString("en-LK")}/${l.priceUnit ?? "day"}` : "No rate"}
          </p>
          {l.typePending && l.status === "pending_review" && (
            <p className="text-[13px] text-ink-2">Your new item type is being reviewed — the ad goes live as soon as it’s approved.</p>
          )}
          {l.status === "rejected" && l.rejectReason && <p className="text-[13px] text-accent-ink">{l.rejectReason}</p>}
          {error && <p role="alert" className="text-[13px] text-accent-ink">{error}</p>}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {l.status === "active" && (
          <Link href={l.publicUrl} className="btn btn-quiet btn-sm" target="_blank">
            <Icon name="share" size={15} stroke={2} /> View
          </Link>
        )}
        <Link href={editHref} className="btn btn-quiet btn-sm">Edit</Link>
        {l.status === "active" && !isItem && (
          <Link href={`/dashboard/listings/${l.id}/boost`} className="btn btn-primary btn-sm">
            <Icon name="sparkle" size={15} stroke={2} /> Boost
          </Link>
        )}
        {(l.status === "active" || l.status === "paused") && (
          <button type="button" disabled={pending} onClick={() => run(() => pause(l.id, l.status === "active"))} className="btn btn-quiet btn-sm">
            {pending && <Spinner />} {l.status === "active" ? "Pause" : "Resume"}
          </button>
        )}
        {confirming ? (
          <>
            <button type="button" disabled={pending} onClick={() => run(() => remove(l.id))} className="btn btn-sm bg-accent text-white">
              {pending && <Spinner />} Delete for good
            </button>
            <button type="button" onClick={() => setConfirming(false)} className="btn btn-quiet btn-sm">Keep</button>
          </>
        ) : (
          <button type="button" aria-label={`Delete ${l.title}`} onClick={() => setConfirming(true)} className="btn btn-quiet btn-sm text-ink-2">
            Delete
          </button>
        )}
      </div>
    </article>
  );
}
