"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { setEnquiryStatus } from "../actions";

const OPTIONS = [
  { value: "contacted", label: "Mark contacted" },
  { value: "closed", label: "Close" },
  { value: "spam", label: "Spam" },
] as const;

export default function EnquiryActions({ id, status }: { id: string; status: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-wrap gap-2 border-t border-line pt-4">
      {OPTIONS.filter((o) => o.value !== status).map((o) => (
        <button
          key={o.value}
          type="button"
          disabled={pending}
          onClick={() => start(async () => { await setEnquiryStatus(id, o.value); router.refresh(); })}
          className="btn btn-quiet btn-sm"
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
