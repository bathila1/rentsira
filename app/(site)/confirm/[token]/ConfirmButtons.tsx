"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import Icon from "@/components/site/Icon";
import { Alert, Spinner } from "@/components/site/forms";
import { absoluteUrl } from "@/utils/seo";
import { declineFromLink, publishFromLink } from "./actions";

export default function ConfirmButtons({ token, phone }: { token: string; phone: string }) {
  const [state, setState] = useState<{ kind: "live"; path: string } | { kind: "declined" } | null>(null);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  if (state?.kind === "live") {
    return (
      <div className="flex flex-col items-center gap-4 text-center [animation:card-in_.35s_ease-out]">
        <span className="flex size-14 items-center justify-center rounded-full bg-[#e7f6ec] text-[#1d6b3a]">
          <Icon name="check" size={28} stroke={2.6} />
        </span>
        <div className="flex flex-col gap-1">
          <h2 className="text-[22px] font-semibold tracking-[-0.02em]">Your ad is live</h2>
          <p className="text-[15px] text-ink-2">Renters can now call and WhatsApp you on {phone}.</p>
        </div>
        <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row">
          <Link href={state.path} className="btn btn-primary">See your ad</Link>
          {typeof navigator !== "undefined" && "share" in navigator && (
            <button type="button" onClick={() => navigator.share({ url: absoluteUrl(state.path) }).catch(() => {})} className="btn btn-quiet">
              <Icon name="share" size={16} /> Share it
            </button>
          )}
        </div>
        <p className="max-w-sm text-[13.5px] text-ink-2">
          Want to edit, pause or boost it yourself? <Link href="/register" className="font-semibold text-accent-ink underline underline-offset-2">Create a free account</Link> with {phone} and verify the number — the ad moves into your dashboard.
        </p>
      </div>
    );
  }

  if (state?.kind === "declined") {
    return (
      <div className="flex flex-col items-center gap-2 text-center">
        <h2 className="text-[20px] font-semibold">Thanks — we’ll fix it</h2>
        <p className="text-[15px] text-ink-2">The ad stays hidden. We’ll contact you to correct it.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {error && <Alert>{error}</Alert>}
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            setError("");
            const r = await publishFromLink(token);
            if (r.ok) setState({ kind: "live", path: r.path ?? "/" });
            else setError(r.error);
          })
        }
        className="btn btn-primary h-13 text-[16px]"
      >
        {pending ? <Spinner /> : <Icon name="check" size={18} stroke={2.6} />} Publish my ad
      </button>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            setError("");
            const r = await declineFromLink(token);
            if (r.ok) setState({ kind: "declined" });
            else setError(r.error);
          })
        }
        className="btn btn-quiet"
      >
        Something isn’t right
      </button>
      <p className="text-center text-[12.5px] text-ink-2">Free — no fees, no commission. By publishing you agree to our <Link href="/terms" className="underline">terms</Link>.</p>
    </div>
  );
}
