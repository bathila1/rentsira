"use client";

import { useEffect } from "react";
import { revealFirstError } from "./forms";

/**
 * Site-wide: after someone presses a button or submits a form, the first
 * error message that appears (an inline field error or an alert) is scrolled
 * into view and its field focused — on every form, without per-form code.
 */
const ERROR = "[data-field-error], [role=alert]";
const WINDOW_MS = 2500;

export default function ErrorRevealer() {
  useEffect(() => {
    let armedUntil = 0;
    let scope: HTMLElement | null = null;

    const arm = (e: Event) => {
      const t = e.target as Element | null;
      const btn = e.type === "submit" ? t : t?.closest?.("button, [type=submit]");
      if (!btn) return;
      armedUntil = Date.now() + WINDOW_MS;
      scope = (btn.closest("form") as HTMLElement | null) ?? null;
    };

    const isError = (n: Node | null): boolean => {
      const el = n instanceof Element ? n : n?.parentElement;
      return !!el && (el.matches(ERROR) || !!el.closest(ERROR) || !!el.querySelector(ERROR));
    };

    const observer = new MutationObserver((records) => {
      if (Date.now() > armedUntil) return;
      const appeared = records.some(
        (r) => (r.type === "characterData" && isError(r.target)) || [...r.addedNodes].some(isError),
      );
      if (!appeared) return;
      armedUntil = 0; // once per action
      const root = scope && document.contains(scope) && scope.querySelector(ERROR) ? scope : null;
      revealFirstError(root);
    });

    document.addEventListener("click", arm, true);
    document.addEventListener("submit", arm, true);
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    return () => {
      document.removeEventListener("click", arm, true);
      document.removeEventListener("submit", arm, true);
      observer.disconnect();
    };
  }, []);
  return null;
}
