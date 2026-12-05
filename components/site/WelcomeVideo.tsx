"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import Icon from "./Icon";

const SEEN = "renta:welcome-seen";
/** Pages where a popup would get in the way of a task. */
const SKIP = /^\/(admin|dashboard|login|register|forgot-password|reset-password|confirm|request|auth)(\/|$)/;

/**
 * The guide video, once per visitor: opens a moment after the page has fully
 * loaded, plays muted (phones block autoplay with sound) with a "Tap for
 * sound" button, closes itself when the video ends, and closes any time with
 * ✕, Esc, or a tap outside. Nothing is downloaded for returning visitors.
 * `?welcome=preview` shows it again (the admin's preview link).
 */
export default function WelcomeVideo({ src }: { src: string }) {
  const path = usePathname() ?? "/";
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [muted, setMuted] = useState(true);
  const video = useRef<HTMLVideoElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const preview = new URLSearchParams(location.search).get("welcome") === "preview";
    if (!preview) {
      if (SKIP.test(path)) return;
      try {
        if (localStorage.getItem(SEEN)) return;
      } catch {
        return;
      }
      const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
      if (conn?.saveData) return;
    }
    let timer = 0;
    const show = () => {
      timer = window.setTimeout(() => {
        setOpen(true);
        try {
          localStorage.setItem(SEEN, "1");
        } catch {}
      }, preview ? 300 : 1200);
    };
    if (document.readyState === "complete") show();
    else window.addEventListener("load", show, { once: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener("load", show);
    };
    // Decided once, on the first page of the visit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const close = useCallback(() => {
    setClosing(true);
    video.current?.pause();
    window.setTimeout(() => setOpen(false), 220);
  }, []);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtn.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, close]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Welcome to renta.lk — how it works"
      className={`fixed inset-0 z-[80] flex items-center justify-center p-4 transition-opacity duration-200 ${closing ? "opacity-0" : "opacity-100"}`}
    >
      <div aria-hidden="true" onClick={close} className="absolute inset-0 bg-black/70 backdrop-blur-sm [animation:overlay-in_.25s_ease-out]" />

      <div className="relative flex max-w-[min(92vw,960px)] flex-col items-center [animation:card-in_.35s_cubic-bezier(.2,.7,.2,1)]">
        <div className="relative overflow-hidden rounded-[24px] bg-black shadow-[0_30px_80px_-20px_rgb(0_0_0/0.7)]">
          <video
            ref={video}
            src={src}
            autoPlay
            muted={muted}
            playsInline
            preload="auto"
            onEnded={close}
            onError={close}
            onTimeUpdate={(e) => {
              const v = e.currentTarget;
              if (bar.current && v.duration) bar.current.style.transform = `scaleX(${v.currentTime / v.duration})`;
            }}
            className="block h-auto max-h-[78svh] w-auto max-w-full min-w-[min(80vw,320px)]"
          />
          {/* Progress */}
          <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 bg-white/15">
            <span ref={bar} className="block h-full origin-left scale-x-0 bg-accent" />
          </span>
          {muted && (
            <button
              type="button"
              onClick={() => {
                setMuted(false);
                if (video.current) {
                  video.current.muted = false;
                  void video.current.play().catch(() => {});
                }
              }}
              className="glass absolute bottom-4 left-1/2 inline-flex h-10 -translate-x-1/2 items-center gap-2 rounded-full px-4 text-[14px] font-semibold text-ink"
            >
              <Icon name="volume" size={18} stroke={2} /> Tap for sound
            </button>
          )}
        </div>

        <button
          ref={closeBtn}
          type="button"
          onClick={close}
          aria-label="Close video"
          className="absolute -top-3 -right-3 flex size-11 items-center justify-center rounded-full bg-white text-ink shadow-[0_6px_20px_rgb(0_0_0/0.35)] transition active:scale-95 sm:-top-4 sm:-right-4"
        >
          <Icon name="close" size={20} stroke={2.4} />
        </button>
        <button type="button" onClick={close} className="mt-3 rounded-full px-4 py-2 text-[14px] font-medium text-white/80 hover:text-white">
          Skip
        </button>
      </div>
    </div>
  );
}
