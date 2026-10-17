"use client";

import { useState } from "react";

type Rate = { label: string; unit: string; value: number };

/** Segmented control between the rates an owner has set. */
export default function PriceTabs({ rates }: { rates: Rate[] }) {
  const [active, setActive] = useState(0);
  if (rates.length === 0) {
    return <p className="text-[28px] font-bold tracking-[-0.03em]">Ask the owner</p>;
  }
  const r = rates[Math.min(active, rates.length - 1)];

  return (
    <div className="flex flex-col gap-3">
      <p className="flex items-baseline gap-1.5">
        <span className="text-[34px] font-bold tracking-[-0.04em] tabular-nums">
          Rs {r.value.toLocaleString("en-LK")}
        </span>
        <span className="text-[16px] text-ink-2">/ {r.unit}</span>
      </p>
      {rates.length > 1 && (
        <div role="tablist" aria-label="Rental period" className="inline-flex self-start rounded-full bg-sunken p-1">
          {rates.map((x, i) => (
            <button
              key={x.label}
              type="button"
              role="tab"
              aria-selected={i === active}
              onClick={() => setActive(i)}
              className={`h-8 rounded-full px-4 text-[14px] font-medium transition ${
                i === active ? "bg-surface text-ink shadow-sm" : "text-ink-2 hover:text-ink"
              }`}
            >
              {x.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
