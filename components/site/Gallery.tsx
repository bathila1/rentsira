"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import Icon from "./Icon";

/**
 * Swipe on phones (native scroll-snap, no library), arrows and thumbnails on
 * larger screens.
 */
export default function Gallery({ images, alt, fallbackIcon }: { images: string[]; alt: string; fallbackIcon: string }) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  if (images.length === 0) {
    return (
      <div className="flex aspect-[4/3] items-center justify-center rounded-[28px] bg-sunken text-ink-2/40">
        <Icon name={fallbackIcon} size={96} stroke={1} />
      </div>
    );
  }

  const go = (i: number) => {
    const el = track.current;
    if (!el) return;
    const next = (i + images.length) % images.length;
    el.scrollTo({ left: next * el.clientWidth, behavior: "smooth" });
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="group relative overflow-hidden bg-sunken max-sm:-mx-5 sm:rounded-[28px]">
        <div
          ref={track}
          onScroll={(e) => {
            const el = e.currentTarget;
            setIndex(Math.round(el.scrollLeft / el.clientWidth));
          }}
          className="flex aspect-[4/3] snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {images.map((src, i) => (
            <div key={src} className="relative h-full w-full shrink-0 snap-center">
              <Image
                src={src}
                alt={`${alt} — photo ${i + 1} of ${images.length}`}
                fill
                priority={i === 0}
                sizes="(min-width: 1024px) 640px, 100vw"
                className="object-cover"
              />
            </div>
          ))}
        </div>

        {images.length > 1 && (
          <>
            <span className="glass absolute right-4 bottom-4 rounded-full px-2.5 py-1 text-[12px] font-semibold text-ink tabular-nums">
              {index + 1} / {images.length}
            </span>
            <button
              type="button"
              aria-label="Previous photo"
              onClick={() => go(index - 1)}
              className="glass absolute top-1/2 left-3 hidden size-10 -translate-y-1/2 items-center justify-center rounded-full text-ink opacity-0 transition group-hover:opacity-100 sm:flex"
            >
              <Icon name="chevronLeft" size={18} stroke={2.4} />
            </button>
            <button
              type="button"
              aria-label="Next photo"
              onClick={() => go(index + 1)}
              className="glass absolute top-1/2 right-3 hidden size-10 -translate-y-1/2 items-center justify-center rounded-full text-ink opacity-0 transition group-hover:opacity-100 sm:flex"
            >
              <Icon name="chevronRight" size={18} stroke={2.4} />
            </button>
          </>
        )}
      </div>

      {images.length > 1 && (
        <div className="hidden gap-2 sm:flex">
          {images.map((src, i) => (
            <button
              key={src}
              type="button"
              onClick={() => go(i)}
              aria-label={`Show photo ${i + 1}`}
              aria-current={i === index}
              className={`relative aspect-[4/3] w-24 overflow-hidden rounded-2xl transition ${
                i === index ? "ring-2 ring-accent ring-offset-2 ring-offset-canvas" : "opacity-60 hover:opacity-100"
              }`}
            >
              <Image src={src} alt="" fill sizes="96px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
