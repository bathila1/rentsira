"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Icon from "@/components/site/Icon";
import FormSteps from "@/components/site/FormSteps";
import LoadingOverlay from "@/components/site/LoadingOverlay";
import { SECTIONS } from "@/lib/catalog";

/** Fired by the "Post ad" buttons when someone is already on this page. */
export const PICK_HINT_EVENT = "renta:post-hint";

/**
 * Step 1 of posting an ad: one tap on what you're renting out opens the next
 * step. If someone taps "Post ad" again while here, they haven't spotted the
 * tiles — so the tiles light up and a hint says what to do.
 */
export default function PostPicker() {
  const router = useRouter();
  const [opening, setOpening] = useState("");
  const [hint, setHint] = useState(false);

  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const show = () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
      setHint(false);
      requestAnimationFrame(() => setHint(true));
      clearTimeout(t);
      t = setTimeout(() => setHint(false), 2600);
    };
    window.addEventListener(PICK_HINT_EVENT, show);
    return () => {
      window.removeEventListener(PICK_HINT_EVENT, show);
      clearTimeout(t);
    };
  }, []);

  const tile = `relative flex h-full min-h-[92px] flex-col items-center justify-center gap-1.5 rounded-2xl bg-surface px-1.5 py-2.5 text-center shadow-[var(--shadow-card)] transition hover:-translate-y-0.5 hover:ring-accent active:scale-[0.96] sm:py-5 ${
    hint ? "ring-2 ring-accent [animation:tile-hint_1.2s_ease-in-out_2]" : "ring-1 ring-line-strong"
  }`;

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4">
      <FormSteps step={0} onBack={() => router.back()} />

      <h1 className="text-[20px] font-bold tracking-[-0.02em] sm:text-[24px]">What are you renting out?</h1>

      <p
        role="status"
        className={`-mt-1 flex items-center gap-2 overflow-hidden rounded-xl bg-accent-soft px-3 text-[14px] font-semibold text-accent-ink transition-all duration-300 ${
          hint ? "max-h-12 py-2.5 opacity-100" : "max-h-0 py-0 opacity-0"
        }`}
      >
        <Icon name="arrowRight" size={16} stroke={2.4} className="rotate-90" /> Tap what you want to rent out to start
      </p>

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
          <Link
            href="/dashboard/items/new?other=1"
            onClick={() => setOpening("Something else")}
            className={`${tile} border-2 border-dashed border-line-strong bg-transparent shadow-none`}
          >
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
