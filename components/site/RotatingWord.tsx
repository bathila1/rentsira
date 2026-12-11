"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const noop = () => () => {};

/**
 * A word that cycles through `words`, always exactly as wide as the word on
 * screen — so the headline stays tight ("Rent speakers", never "Rent     speakers")
 * and the line re-centres smoothly as the width animates.
 *
 * Server render and no-JS show the first word in normal text flow. Respects
 * prefers-reduced-motion (stays on the first word).
 */
export default function RotatingWord({
  words,
  interval = 2400,
  className = "",
}: {
  words: readonly string[];
  interval?: number;
  className?: string;
}) {
  const [index, setIndex] = useState(0);
  // Server HTML (and the first client render) holds only the first word, so
  // crawlers never see every rotating word run together.
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const [width, setWidth] = useState<number | null>(null);
  const refs = useRef<(HTMLSpanElement | null)[]>([]);

  const measure = useCallback(() => {
    const el = refs.current[index];
    if (el) setWidth(el.offsetWidth);
  }, [index]);

  useLayoutEffect(measure, [measure, mounted]);

  // Widths change when the web font finishes loading or the viewport resizes.
  useEffect(() => {
    document.fonts?.ready.then(measure).catch(() => {});
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % words.length), interval);
    return () => clearInterval(t);
  }, [words.length, interval]);

  if (!mounted) return <span className={`inline-block whitespace-nowrap ${className}`}>{words[0]}</span>;

  return (
    <span
      className={`relative inline-block text-left align-bottom transition-[width] duration-500 ease-[cubic-bezier(.2,.8,.2,1)] ${className}`}
      style={{ width: width ?? undefined }}
    >
      {/* In-flow sizer: gives the line its height (and width before hydration). */}
      <span className="invisible whitespace-nowrap">{words[index]}</span>
      {words.map((w, i) => (
        <span
          key={w}
          ref={(el) => {
            refs.current[i] = el;
          }}
          className={`absolute top-0 left-0 whitespace-nowrap transition duration-500 ease-[cubic-bezier(.2,.8,.2,1)] ${
            i === index ? "translate-y-0 opacity-100" : i === (index - 1 + words.length) % words.length ? "-translate-y-[0.3em] opacity-0" : "translate-y-[0.3em] opacity-0"
          }`}
        >
          {w}
        </span>
      ))}
    </span>
  );
}
