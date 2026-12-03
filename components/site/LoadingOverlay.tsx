"use client";

import Icon from "./Icon";

/**
 * Full-screen "working on it" popup: dims the page behind it, shows a card
 * with a spinner and one line. Used while locating the user and while a
 * search or navigation is in flight, so the page never looks frozen.
 */
export default function LoadingOverlay({
  open,
  title,
  detail,
  icon = "search",
}: {
  open: boolean;
  title: string;
  detail?: string;
  icon?: string;
}) {
  if (!open) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/30 p-6 backdrop-blur-[6px] [animation:overlay-in_.18s_ease-out]"
    >
      <div className="card flex w-full max-w-[280px] flex-col items-center gap-3 px-6 py-7 text-center [animation:card-in_.22s_cubic-bezier(.2,.8,.2,1)]">
        <span className="relative flex size-14 items-center justify-center">
          <span className="absolute inset-0 animate-spin rounded-full border-[3px] border-accent/15 border-t-accent" />
          <Icon name={icon} size={22} stroke={2.2} className="text-accent" />
        </span>
        <p className="text-[16px] font-semibold tracking-[-0.01em]">{title}</p>
        {detail && <p className="-mt-1.5 text-[13px] text-ink-2">{detail}</p>}
      </div>
    </div>
  );
}
