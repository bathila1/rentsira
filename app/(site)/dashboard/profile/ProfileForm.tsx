"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Alert, Field, Spinner } from "@/components/site/forms";
import { updateProfile } from "../actions";

export default function ProfileForm({
  email,
  verified,
  phoneLocked = false,
  initial,
}: {
  /** Empty for mobile-number accounts (their email is a placeholder). */
  email: string;
  verified: boolean;
  /** Mobile-number accounts sign in with it: changed only through support. */
  phoneLocked?: boolean;
  initial: { full_name: string; phone: string; phoneWhatsapp: string };
}) {
  const router = useRouter();
  const [f, setF] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [pending, start] = useTransition();
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF((p) => ({ ...p, [k]: e.target.value }));
  const phoneChanged = f.phone.replace(/\D/g, "") !== initial.phone.replace(/\D/g, "");

  return (
    <form
      className="card flex flex-col gap-5 p-5 sm:p-7"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await updateProfile(f);
          if (!r.ok) {
            setErrors(r.fields ?? {});
            if (!r.fields || !Object.keys(r.fields).length) setMsg({ tone: "error", text: r.error });
            return;
          }
          setErrors({});
          setMsg({ tone: "success", text: "Saved." });
          router.refresh();
        });
      }}
    >
      {msg && <Alert tone={msg.tone}>{msg.text}</Alert>}
      {email && <Field label="Email"><input value={email} disabled className="field opacity-60" /></Field>}
      <Field label="Name shown on your listings" error={errors.full_name}>
        <input value={f.full_name} onChange={set("full_name")} maxLength={80} className="field" />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          label={verified && !phoneChanged ? "Mobile · verified ✓" : "Mobile"}
          error={errors.phone}
          hint={phoneLocked ? "You sign in with this number. To change it, WhatsApp us on 076 479 0033." : verified && phoneChanged ? "Changing it means verifying the new number." : undefined}
        >
          <input type="tel" value={f.phone} onChange={set("phone")} disabled={phoneLocked} className={`field ${phoneLocked ? "opacity-60" : ""}`} />
        </Field>
        <Field label="WhatsApp" error={errors.phoneWhatsapp}>
          <input type="tel" value={f.phoneWhatsapp} onChange={set("phoneWhatsapp")} placeholder="Same as mobile" className="field" />
        </Field>
      </div>
      <button type="submit" disabled={pending} className="btn btn-primary self-end">{pending && <Spinner />} Save</button>
    </form>
  );
}
