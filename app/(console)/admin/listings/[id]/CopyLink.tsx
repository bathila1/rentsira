"use client";

import { useState } from "react";
import Icon from "@/components/site/Icon";

export default function CopyLink({ text, label = "Copy link" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1800);
        } catch {}
      }}
      className="btn btn-quiet btn-sm"
    >
      <Icon name={done ? "check" : "copy"} size={15} stroke={2.2} /> {done ? "Copied" : label}
    </button>
  );
}
