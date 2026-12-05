"use client";

import { useState } from "react";
import Icon from "./Icon";

/** The phone's share sheet where there is one; otherwise copies the link. */
export default function ShareButton({ url, title, className = "btn btn-quiet" }: { url: string; title: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        if (navigator.share) {
          try {
            await navigator.share({ title, url });
            return;
          } catch (e) {
            if ((e as Error).name === "AbortError") return;
          }
        }
        try {
          await navigator.clipboard.writeText(url);
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        } catch {}
      }}
      className={className}
    >
      <Icon name={copied ? "check" : "share"} size={18} stroke={2} /> {copied ? "Link copied" : "Share"}
    </button>
  );
}
