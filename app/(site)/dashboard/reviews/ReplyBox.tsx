"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Alert, Spinner } from "@/components/site/forms";
import { REPLY_MAX, REPORT_REASONS } from "@/lib/review-rules";
import { ownerReportReview, replyToReview } from "@/app/(site)/reviews/actions";

/** Owner's one public reply (editable) + "Report" for an unfair review. */
export default function ReplyBox({ reviewId, initial }: { reviewId: string; initial: string | null }) {
  const router = useRouter();
  const [text, setText] = useState(initial ?? "");
  const [open, setOpen] = useState(!initial);
  const [reporting, setReporting] = useState(false);
  const [msg, setMsg] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [pending, start] = useTransition();

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, ok: string) =>
    start(async () => {
      setMsg(null);
      const r = await fn().catch(() => ({ ok: false, error: "Couldn’t save. Try again." }));
      if (!r.ok) return setMsg({ tone: "error", text: r.error ?? "Couldn’t save. Try again." });
      setMsg({ tone: "success", text: ok });
      setReporting(false);
      router.refresh();
    });

  return (
    <div className="flex flex-col gap-2">
      {open ? (
        <form
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => replyToReview(reviewId, text), text.trim() ? "Reply saved." : "Reply removed.");
          }}
        >
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={REPLY_MAX}
            rows={2}
            placeholder="Reply publicly (optional)"
            className="field h-auto min-h-[72px] resize-none py-2.5 text-[15px]"
          />
          <div className="flex gap-2">
            <button type="submit" disabled={pending} className="btn btn-primary btn-sm">
              {pending && <Spinner />} Save reply
            </button>
            <button type="button" onClick={() => setReporting((v) => !v)} className="btn btn-quiet btn-sm text-ink-2">
              Report
            </button>
          </div>
        </form>
      ) : (
        <div className="flex gap-2">
          <button type="button" onClick={() => setOpen(true)} className="btn btn-quiet btn-sm">
            Edit reply
          </button>
          <button type="button" onClick={() => setReporting((v) => !v)} className="btn btn-quiet btn-sm text-ink-2">
            Report
          </button>
        </div>
      )}
      {reporting && (
        <div className="flex flex-wrap gap-2">
          {REPORT_REASONS.map((x) => (
            <button key={x} type="button" disabled={pending} onClick={() => run(() => ownerReportReview(reviewId, x), "Reported. We’ll take a look.")} className="chip">
              {x}
            </button>
          ))}
        </div>
      )}
      {msg && <Alert tone={msg.tone}>{msg.text}</Alert>}
    </div>
  );
}
