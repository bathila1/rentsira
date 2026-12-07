"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export function Field({
  label,
  error,
  hint,
  children,
  className = "",
}: {
  label: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={`flex flex-col gap-1.5 ${className}`}>
      <span className="text-[13px] font-medium text-ink-2">{label}</span>
      {children}
      {error ? (
        <span role="alert" data-field-error className="text-[13px] font-medium text-accent-ink">{error}</span>
      ) : hint ? (
        <span className="text-[12px] text-ink-2">{hint}</span>
      ) : null}
    </label>
  );
}

/**
 * After a failed submit: bring the first field with an error to the middle of
 * the screen and put the cursor in it (or the first message, if it has no
 * input). Runs after React has painted the error messages.
 */
export function revealFirstError(root?: HTMLElement | null) {
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      const scope: ParentNode = root ?? document;
      const msg = scope.querySelector<HTMLElement>("[data-field-error]") ?? scope.querySelector<HTMLElement>("[role=alert]");
      if (!msg) return;
      // The control the message belongs to — only a visible one (a photo
      // picker's real <input type=file> is hidden; its "Add photos" button isn't).
      const visible = (el: HTMLElement) => el.getClientRects().length > 0 && !el.hasAttribute("disabled");
      const box = msg.closest("label, section, fieldset");
      const field = box
        ? [...box.querySelectorAll<HTMLElement>("input:not([type=hidden]), select, textarea, button")].find(visible)
        : undefined;
      // Centre it, so the sticky Back / Next bar never hides it.
      (field ?? msg).scrollIntoView({ behavior: "smooth", block: "center" });
      field?.focus({ preventScroll: true });
    }),
  );
}

/** Steps and page changes: always land at the very top, never half-way. */
export function scrollToTop() {
  window.scrollTo({ top: 0, behavior: "smooth" });
}

export function Alert({ tone = "error", children }: { tone?: "error" | "success" | "info"; children: React.ReactNode }) {
  const styles = {
    error: "bg-accent-soft text-accent-ink",
    success: "bg-[#e9f8ef] text-[#146c38] dark:bg-[#0f2a1b] dark:text-[#6fdc9c]",
    info: "bg-sunken text-ink",
  }[tone];
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`rounded-2xl px-4 py-3 text-[14px] font-medium ${styles}`}>
      {children}
    </div>
  );
}

/** Segmented control (two to four options). */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="grid auto-cols-fr grid-flow-col rounded-2xl bg-sunken p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={`h-10 min-w-0 truncate rounded-xl px-2 text-[14.5px] font-medium whitespace-nowrap transition sm:px-3 sm:text-[15px] ${
            value === o.value ? "bg-surface text-ink shadow-sm" : "text-ink-2 hover:text-ink"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Six boxes, auto-advance, paste-aware. */
export function OtpInput({ value, onChange, disabled }: { value: string; onChange: (v: string) => void; disabled?: boolean }) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = value.padEnd(6, " ").slice(0, 6).split("");

  const set = (i: number, d: string) => {
    const next = digits.map((x, j) => (j === i ? d : x)).join("").replace(/\s+$/, "");
    onChange(next.replace(/\s/g, ""));
  };

  return (
    <div className="flex gap-2" onPaste={(e) => {
      const p = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
      if (p) { e.preventDefault(); onChange(p); refs.current[Math.min(p.length, 5)]?.focus(); }
    }}>
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => { refs.current[i] = el; }}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          aria-label={`Digit ${i + 1}`}
          maxLength={i === 0 ? 6 : 1}
          disabled={disabled}
          value={d.trim()}
          onChange={(e) => {
            const all = e.target.value.replace(/\D/g, "");
            // The phone's "From Messages" autofill (and some keyboards' paste)
            // puts the whole code into one box: spread it across all six.
            if (all.length > 1) {
              const full = (i === 0 ? all : digits.slice(0, i).join("").replace(/\s/g, "") + all).slice(0, 6);
              onChange(full);
              refs.current[Math.min(full.length, 5)]?.focus();
              return;
            }
            set(i, all || " ");
            if (all && i < 5) refs.current[i + 1]?.focus();
          }}
          onKeyDown={(e) => {
            if (e.key === "Backspace" && !d.trim() && i > 0) refs.current[i - 1]?.focus();
          }}
          className="h-14 w-full min-w-0 rounded-2xl bg-sunken text-center text-[22px] font-semibold text-ink outline-none ring-1 ring-transparent transition focus:bg-surface focus:ring-accent disabled:opacity-50"
        />
      ))}
    </div>
  );
}

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opts: Record<string, unknown>) => string;
      reset: (id?: string) => void;
      remove?: (id: string) => void;
    };
  }
}

const TURNSTILE_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let turnstileScript: Promise<void> | null = null;
function loadTurnstile() {
  turnstileScript ??= new Promise<void>((resolve, reject) => {
    if (window.turnstile) return resolve();
    const s = document.createElement("script");
    s.src = TURNSTILE_SRC;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      turnstileScript = null;
      reject(new Error("turnstile"));
    };
    document.head.appendChild(s);
  });
  return turnstileScript;
}

/**
 * Cloudflare Turnstile bot check for a form.
 *
 *   const human = useTurnstile();
 *   …{human.widget}…
 *   <button disabled={busy || !human.ready}>
 *   const token = await human.take();   // on submit
 *
 * Invisible for real people ("interaction-only"): a checkbox only appears
 * when Cloudflare is unsure. `ready` stays false until Cloudflare has passed
 * this visitor, so submit buttons wait for it; if the check fails, the widget
 * shows a short error under it. take() hands over the token and immediately
 * asks for a fresh one — tokens are single-use, so a retry after a wrong
 * password or a "Resend code" still passes.
 * Does nothing (always ready) until the site key is configured.
 */
export function useTurnstile() {
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const box = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const token = useRef<string | null>(null);
  const waiting = useRef<((t: string | undefined) => void)[]>([]);
  const [ready, setReady] = useState(!siteKey);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!siteKey || !box.current) return;
    const el = box.current;
    let cancelled = false;
    const fail = (msg: string) => {
      token.current = null;
      setReady(false);
      setError(msg);
    };
    loadTurnstile()
      .then(() => {
        if (cancelled || !window.turnstile || widgetId.current) return;
        widgetId.current = window.turnstile.render(el, {
          sitekey: siteKey,
          appearance: "interaction-only",
          theme: "light",
          size: "flexible",
          callback: (t: string) => {
            token.current = t;
            setReady(true);
            setError("");
            waiting.current.splice(0).forEach((done) => done(t));
          },
          "expired-callback": () => {
            token.current = null;
            setReady(false);
            if (widgetId.current) window.turnstile?.reset(widgetId.current);
          },
          "error-callback": () => fail("Security check failed. Refresh the page and try again."),
          "timeout-callback": () => fail("Security check timed out. Tick the box to try again."),
          "unsupported-callback": () => fail("This browser can’t run the security check. Try another browser."),
        });
      })
      .catch(() => !cancelled && fail("Couldn’t load the security check. Check your connection and refresh."));
    return () => {
      cancelled = true;
      if (widgetId.current) window.turnstile?.remove?.(widgetId.current);
      widgetId.current = null;
    };
  }, [siteKey]);

  const take = useCallback(async (): Promise<string | undefined> => {
    if (!siteKey) return undefined;
    const t =
      token.current ??
      (await new Promise<string | undefined>((resolve) => {
        waiting.current.push(resolve);
        setTimeout(() => resolve(undefined), 20_000);
      }));
    token.current = null;
    setReady(false);
    if (widgetId.current) window.turnstile?.reset(widgetId.current);
    return t;
  }, [siteKey]);

  const widget = siteKey ? (
    <div className="flex flex-col gap-1.5 empty:hidden">
      <div ref={box} className="empty:hidden" />
      {error && (
        <p role="alert" className="text-[13px] font-medium text-accent-ink">
          {error}
        </p>
      )}
    </div>
  ) : null;
  return { widget, take, ready };
}


/**
 * Resizes a photo in the browser before upload: longest side 1600px, JPEG.
 * Redrawing through a canvas also drops EXIF data — including the GPS
 * location phones embed in photos.
 */
export async function compressImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" } as ImageBitmapOptions);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  return await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not read that image"))), "image/jpeg", 0.85),
  );
}

export function useCountdown() {
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);
  return [left, setLeft] as const;
}

export function Spinner() {
  return <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />;
}
