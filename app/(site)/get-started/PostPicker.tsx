"use client";

import { useState } from "react";
import Link from "next/link";
import Icon from "@/components/site/Icon";
import FormSteps from "@/components/site/FormSteps";
import LoadingOverlay from "@/components/site/LoadingOverlay";
import { SECTIONS } from "@/lib/catalog";

/**
 * Step 1 of posting an ad: one tap on what you're renting out opens the next
 * step. A compact icon grid so every option fits on one phone screen.
 */
export default function PostPicker() {
  const [opening, setOpening] = useState("");

  const tile =
    "flex h-full min-h-[92px] flex-col items-center justify-center gap-1.5 rounded-2xl bg-surface px-1.5 py-2.5 text-center shadow-[var(--shadow-card)] ring-1 ring-transparent transition hover:ring-line-strong active:scale-[0.96] sm:py-5";

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4">
      <FormSteps step={0} />

      <h1 className="text-[20px] font-bold tracking-[-0.02em] sm:text-[24px]">What are you renting out?</h1>

      <ul className="-mt-1 grid grid-cols-3 gap-2 sm:grid-cols-5 sm:gap-3">
        {SECTIONS.map((s) => (
          <li key={s.slug}>
            <Link
              href={s.slug === "vehicles" ? "/dashboard/listings/new" : `/dashboard/items/new?section=${s.slug}`}
              onClick={() => setOpening(s.name)}
              className={tile}
            >
              <span
                className="flex size-10 items-center justify-center rounded-full"
                style={{ background: `rgb(${s.tint} / 0.14)`, color: `color-mix(in srgb, rgb(${s.tint}) 78%, var(--ink))` }}
              >
                <Icon name={s.icon} size={22} stroke={1.9} />
              </span>
              <span className="text-[13px] leading-tight font-semibold">{s.name}</span>
            </Link>
          </li>
        ))}
        <li>
          <Link href="/dashboard/items/new?other=1" onClick={() => setOpening("Something else")} className={`${tile} border-2 border-dashed border-line-strong bg-transparent shadow-none`}>
            <span className="flex size-10 items-center justify-center rounded-full bg-sunken text-ink-2">
              <Icon name="plus" size={22} stroke={2.2} />
            </span>
            <span className="text-[13px] leading-tight font-semibold">Something else</span>
          </Link>
        </li>
      </ul>

      <p className="text-center text-[13px] text-ink-2">Free to post · Renters call or WhatsApp you directly</p>

      <LoadingOverlay open={!!opening} icon="plus" title="Opening the form" detail={opening} />
    </div>
  );
}
