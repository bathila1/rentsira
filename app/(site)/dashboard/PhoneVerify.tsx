"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Icon from "@/components/site/Icon";
import { Alert, OtpInput, Spinner, useCountdown } from "@/components/site/forms";
import { confirmPhoneCode, sendPhoneCode } from "./actions";

export default function PhoneVerify({ phone }: { phone: string | null }) {
  const router = useRouter();
  const [stage, setStage] = useState<"idle" | "sent">("idle");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const [left, setLeft] = useCountdown();

  const send = () =>
    start(async () => {
      setError("");
      const r = await sendPhoneCode();
      if (!r.ok) return setError(r.error);
      setStage("sent");
      setLeft(60);
    });

  const confirm = (value: string) =>
    start(async () => {
      setError("");
      const r = await confirmPhoneCode(value);
      if (!r.ok) {
        setError(r.error);
        setCode("");
        return;
      }
      router.refresh();
    });

  return (
    <section className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-5 sm:p-5">
      <span className="hidden size-12 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent sm:flex">
        <Icon name="shield" size={24} stroke={2.2} />
      </span>
      <div className="flex flex-1 flex-col gap-1">
        <h2 className="flex items-center gap-2.5 text-[17px] font-bold tracking-[-0.015em]">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent sm:hidden">
            <Icon name="shield" size={19} stroke={2.2} />
          </span>
          Verify your mobile number
        </h2>
        <p className="text-[14px] leading-relaxed text-ink-2">
          {phone
            ? <>Verified owners’ listings go live instantly. We’ll text a code to <strong className="text-ink">{phone}</strong>.</>
            : <>Add your mobile number in <Link href="/dashboard/profile" className="underline">Profile</Link> first.</>}
        </p>
        {error && <div className="mt-2"><Alert>{error}</Alert></div>}
      </div>
      {phone && stage === "idle" && (
        <button type="button" onClick={send} disabled={pending} className="btn btn-primary w-full sm:w-auto">
          {pending ? <Spinner /> : <Icon name="chat" size={18} stroke={2.2} />} Send code
        </button>
      )}
      {phone && stage === "sent" && (
        <div className="flex w-full flex-col gap-2 sm:w-72">
          <OtpInput
            value={code}
            disabled={pending}
            onChange={(v) => {
              setCode(v);
              if (v.length === 6) confirm(v);
            }}
          />
          <button type="button" disabled={left > 0 || pending} onClick={send} className="self-end text-[13px] font-medium text-accent-ink disabled:text-ink-2">
            {left > 0 ? `Resend in ${left}s` : "Resend code"}
          </button>
        </div>
      )}
    </section>
  );
}
