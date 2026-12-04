"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import Icon from "./Icon";

export type HubCard = {
  slug: string;
  name: string;
  icon: string;
  tint: string;
  image: string | null;
  count: number;
};

/**
 * The home-page section cards: image + title, with a small count badge.
 * Sections without ads yet look quieter, and tapping one explains that
 * instead of opening an empty page — while staying a real link for Google.
 */
export default function HubCards({ cards }: { cards: HubCard[] }) {
  const [empty, setEmpty] = useState<HubCard | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (empty) dialog.current?.showModal();
    else dialog.current?.close();
  }, [empty]);

  return (
    <>
      <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-6">
        {/* Sections with ads first; within each group the usual order (stable sort). */}
        {[...cards].sort((a, b) => Number(b.count > 0) - Number(a.count > 0)).map((c, i) => (
          <li key={c.slug}>
            <Link
              href={c.slug === "vehicles" ? "/vehicle-rent" : `/${c.slug}`}
              onClick={(e) => {
                if (c.count === 0) {
                  e.preventDefault();
                  setEmpty(c);
                }
              }}
              className={`card group relative flex h-full items-center gap-3 p-3 transition duration-300 hover:-translate-y-0.5 sm:flex-col sm:items-start sm:gap-3 sm:p-4 ${
                c.count === 0 ? "opacity-70 saturate-[0.6]" : ""
              }`}
            >
              <Thumb card={c} priority={i < 4} />
              <span className="min-w-0 text-[15px] leading-tight font-semibold tracking-[-0.015em] text-ink sm:text-[16px]">{c.name}</span>
              {c.count > 0 && (
                <span className="absolute top-2 right-2 rounded-full bg-accent px-1.5 py-0.5 text-[11px] leading-none font-bold text-white tabular-nums">
                  {c.count}
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialog}
        onClose={() => setEmpty(null)}
        onClick={(e) => e.target === dialog.current && setEmpty(null)}
        className="m-auto w-[min(92vw,360px)] rounded-[24px] bg-surface p-0 text-ink shadow-[var(--shadow-float)] backdrop:bg-slate-900/35 backdrop:backdrop-blur-[4px]"
      >
        {empty && (
          <div className="relative flex flex-col items-center gap-3 px-6 pt-7 pb-6 text-center">
            <button
              type="button"
              aria-label="Close"
              onClick={() => setEmpty(null)}
              className="absolute top-3 right-3 flex size-10 items-center justify-center rounded-full bg-sunken text-ink-2 transition hover:text-ink"
            >
              <Icon name="close" size={18} stroke={2.4} />
            </button>
            <Thumb card={empty} />
            <h2 className="text-[18px] font-bold tracking-[-0.02em]">No {empty.name.toLowerCase()} ads yet</h2>
            <p className="-mt-1 text-[14px] leading-relaxed text-ink-2">Have one to rent out? Post it free and get the first calls.</p>
            <Link href={`/dashboard/items/new?section=${empty.slug}`} className="btn btn-primary mt-1 w-full">
              <Icon name="plus" size={18} stroke={2.4} /> Post a free ad
            </Link>
            <Link href={`/${empty.slug}`} className="btn btn-quiet w-full">
              Have a look anyway
            </Link>
          </div>
        )}
      </dialog>
    </>
  );
}

function Thumb({ card, priority = false }: { card: HubCard; priority?: boolean }) {
  return card.image ? (
    <span className="relative size-12 shrink-0 overflow-hidden rounded-2xl sm:size-16">
      <Image src={card.image} alt="" fill sizes="64px" priority={priority} className="object-cover" />
    </span>
  ) : (
    <span
      className="flex size-12 shrink-0 items-center justify-center rounded-2xl"
      style={{ background: `rgb(${card.tint} / 0.12)`, color: `color-mix(in srgb, rgb(${card.tint}) 78%, var(--ink))` }}
    >
      <Icon name={card.icon} size={24} stroke={1.8} />
    </span>
  );
}
