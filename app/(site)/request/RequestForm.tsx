"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import Icon from "@/components/site/Icon";
import { Alert, Field, OtpInput, Segmented, Spinner, useCountdown, useTurnstile } from "@/components/site/forms";
import { CATEGORIES, DISTRICTS } from "@/lib/catalog";
import { todayLK } from "@/lib/time";
import { LICENCE_TYPES, PURPOSES, enquiryBase, enquiryRuleErrors, stepFieldErrors, type EnquiryInput } from "@/lib/validation";
import { sendRequestCode, submitRequest } from "./actions";

const STEP1 = ["category", "pickup_date", "pickup_time", "return_date", "return_time", "district", "pickup_location", "passengers", "purpose", "wedding_hours"];

export default function RequestForm({
  listingId,
  category,
  defaultDistrict,
  wedding,
  withDriverDefault,
}: {
  listingId: string | null;
  category: string | null;
  defaultDistrict: string;
  wedding: boolean;
  withDriverDefault: boolean;
}) {
  const today = todayLK();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [f, setF] = useState({
    category: category ?? "car-rent",
    pickup_date: "",
    pickup_time: "09:00",
    return_date: "",
    return_time: "18:00",
    district: defaultDistrict,
    pickup_location: "",
    with_driver: wedding || withDriverDefault,
    passengers: "2",
    purpose: (wedding ? "Wedding" : "Personal") as (typeof PURPOSES)[number],
    wedding_hours: "4",
    decoration: true,
    renter_name: "",
    renter_phone: "",
    whatsapp_same: true,
    whatsapp: "",
    residency: "Sri Lankan resident" as "Sri Lankan resident" | "Foreign national",
    licence: null as (typeof LICENCE_TYPES)[number] | null,
    notes: "",
    agree_documents: false,
    agree_terms: false,
    code: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const human = useTurnstile();
  const [left, setLeft] = useCountdown();
  const [pending, start] = useTransition();
  const [done, setDone] = useState<{ ref: string; ownerPhone: string | null } | null>(null);

  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((p) => ({ ...p, [k]: v }));
  const text = (k: keyof typeof f) => ({
    value: String(f[k] ?? ""),
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => set(k, e.target.value as never),
  });

  const payload = (): EnquiryInput =>
    ({
      ...f,
      listing_id: listingId,
      category: listingId ? null : f.category,
      wedding_hours: f.purpose === "Wedding" ? f.wedding_hours : null,
      licence: f.with_driver ? null : f.licence,
    }) as unknown as EnquiryInput;

  function next() {
    // Step 1's fields plus the date and licence rules, checked now — not
    // discovered at the final submit.
    const mine = stepFieldErrors(enquiryBase, enquiryRuleErrors, payload() as unknown as Record<string, unknown>, [...STEP1, "licence"]);
    setErrors(mine);
    if (Object.keys(mine).length) return;
    setStep(2);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const sendCode = () =>
    start(async () => {
      setError("");
      const r = await sendRequestCode(f.renter_phone, await human.take());
      if (!r.ok) {
        if (r.fields && Object.keys(r.fields).length) setErrors((e) => ({ ...e, ...r.fields }));
        else setError(r.error);
        return;
      }
      setCodeSent(true);
      setLeft(60);
    });

  const submit = () =>
    start(async () => {
      setError("");
      const r = await submitRequest(payload());
      if (!r.ok) {
        if (r.fields && Object.keys(r.fields).length) setErrors(r.fields);
        else setError(r.error);
        return;
      }
      setDone(r.data!);
      setStep(3);
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

  if (step === 3 && done) {
    return (
      <div className="card flex flex-col items-center gap-4 px-6 py-12 text-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-[#e9f8ef] text-[#146c38]"><Icon name="check" size={32} stroke={2.6} /></span>
        <h2 className="title-2">Request sent</h2>
        <p className="max-w-sm text-[15px] text-ink-2">
          Your reference is <strong className="text-ink">{done.ref}</strong>.{" "}
          {listingId ? "The owner will call or WhatsApp you to confirm." : "We’ll be in touch with matching owners soon."}
        </p>
        {done.ownerPhone && (
          <a href={`tel:${done.ownerPhone}`} className="btn btn-quiet"><Icon name="phone" size={18} /> Call the owner now</a>
        )}
        <p className="max-w-sm text-[13px] text-ink-2">Never pay before you’ve seen the vehicle and the owner’s ID.</p>
        <Link href="/" className="btn btn-primary mt-2">Done</Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-3" aria-label={`Step ${step} of 2`}>
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-sunken">
          <div className="h-full rounded-full bg-accent transition-all duration-500" style={{ width: step === 1 ? "50%" : "100%" }} />
        </div>
        <span className="text-[13px] font-medium text-ink-2">Step {step} of 2</span>
      </div>

      {error && <Alert>{error}</Alert>}

      {step === 1 && (
        <div className="card flex flex-col gap-5 p-5 sm:p-7">
          <h2 className="text-[19px] font-semibold tracking-[-0.015em]">{wedding ? "Your wedding day" : "Your trip"}</h2>

          {!listingId && (
            <Field label="What do you need?" error={errors.category}>
              <select {...text("category")} className="field cursor-pointer">
                {CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.noun}</option>)}
              </select>
            </Field>
          )}

          <div className="grid grid-cols-[1fr_auto] gap-3">
            <Field label="Pickup date" error={errors.pickup_date}><input type="date" min={today} {...text("pickup_date")} className="field" /></Field>
            <Field label="Time"><input type="time" {...text("pickup_time")} className="field w-32" /></Field>
            <Field label="Return date" error={errors.return_date}><input type="date" min={f.pickup_date || today} {...text("return_date")} className="field" /></Field>
            <Field label="Time"><input type="time" {...text("return_time")} className="field w-32" /></Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="District" error={errors.district}>
              <select {...text("district")} className="field cursor-pointer">
                <option value="">Choose</option>
                {DISTRICTS.map((d) => <option key={d.slug} value={d.name}>{d.name}</option>)}
              </select>
            </Field>
            <Field label="Pickup location" error={errors.pickup_location}>
              <input {...text("pickup_location")} placeholder="Town, hotel or airport" maxLength={80} className="field" />
            </Field>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-ink-2">Driver</span>
            <Segmented
              label="Driver"
              value={f.with_driver ? "driver" : "self"}
              onChange={(v) => set("with_driver", v === "driver")}
              options={[{ value: "self", label: "Without driver" }, { value: "driver", label: "With driver" }]}
            />
          </div>

          {!f.with_driver && (
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1.5 text-[13px] font-medium text-ink-2">Licence you’ll drive on</legend>
              {LICENCE_TYPES.map((l) => (
                <label key={l} className={`flex cursor-pointer items-center gap-3 rounded-2xl px-4 py-3 ring-1 transition ${f.licence === l ? "bg-accent-soft ring-accent" : "bg-sunken ring-transparent"}`}>
                  <input type="radio" name="licence" checked={f.licence === l} onChange={() => set("licence", l)} className="accent-[var(--accent)]" />
                  <span className="text-[15px]">{l}</span>
                </label>
              ))}
              {f.licence === "Foreign licence only" && (
                <Alert tone="info">To drive in Sri Lanka you also need an AA Ceylon recognition permit or a temporary Sri Lankan licence. Get one before pickup, or choose “With driver”.</Alert>
              )}
              {errors.licence && <p role="alert" data-field-error className="text-[13px] font-medium text-accent-ink">{errors.licence}</p>}
            </fieldset>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Passengers" error={errors.passengers}><input inputMode="numeric" {...text("passengers")} className="field" /></Field>
            <Field label="Purpose">
              <select {...text("purpose")} className="field cursor-pointer">
                {PURPOSES.map((p) => <option key={p}>{p}</option>)}
              </select>
            </Field>
          </div>

          {f.purpose === "Wedding" && (
            <div className="grid gap-4 rounded-2xl bg-ivory p-4 sm:grid-cols-2">
              <Field label="Hours needed" error={errors.wedding_hours}><input inputMode="numeric" {...text("wedding_hours")} className="field" /></Field>
              <label className="flex items-center gap-3 self-end rounded-2xl bg-surface px-4 py-3">
                <input type="checkbox" checked={f.decoration} onChange={(e) => set("decoration", e.target.checked)} className="size-4 accent-[var(--accent)]" />
                <span className="text-[15px]">Decoration wanted</span>
              </label>
            </div>
          )}

          <button type="button" onClick={next} className="btn btn-primary mt-2">Continue</button>
        </div>
      )}

      {step === 2 && (
        <div className="card flex flex-col gap-5 p-5 sm:p-7">
          <div className="flex items-center justify-between">
            <h2 className="text-[19px] font-semibold tracking-[-0.015em]">About you</h2>
            <button type="button" onClick={() => setStep(1)} className="text-[14px] font-medium text-accent-ink">Edit trip</button>
          </div>

          <Field label="Full name" error={errors.renter_name}>
            <input autoComplete="name" {...text("renter_name")} maxLength={80} className="field" />
          </Field>

          <Field label="Mobile number" error={errors.renter_phone} hint="We’ll text you a code to confirm it’s really you.">
            <div className="flex gap-2">
              <input type="tel" inputMode="tel" autoComplete="tel" placeholder="077 123 4567" {...text("renter_phone")} disabled={codeSent} className="field" />
              <button type="button" onClick={sendCode} disabled={pending || left > 0 || !human.ready} className="btn btn-ink shrink-0 px-5">
                {pending && !codeSent ? <Spinner /> : null}
                {codeSent ? (left > 0 ? `${left}s` : "Resend") : "Send code"}
              </button>
            </div>
          </Field>
          {human.widget}

          {codeSent && (
            <Field label="6-digit code" error={errors.code}>
              <OtpInput value={f.code} onChange={(v) => set("code", v)} disabled={pending} />
            </Field>
          )}

          <label className="flex items-center gap-3">
            <input type="checkbox" checked={f.whatsapp_same} onChange={(e) => set("whatsapp_same", e.target.checked)} className="size-4 accent-[var(--accent)]" />
            <span className="text-[15px]">Use this number for WhatsApp</span>
          </label>
          {!f.whatsapp_same && (
            <Field label="WhatsApp number" error={errors.whatsapp}><input type="tel" {...text("whatsapp")} className="field" /></Field>
          )}

          <div className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-ink-2">You are a</span>
            <Segmented
              label="Residency"
              value={f.residency}
              onChange={(v) => set("residency", v)}
              options={[{ value: "Sri Lankan resident", label: "Sri Lankan resident" }, { value: "Foreign national", label: "Visitor" }]}
            />
          </div>

          <Field label="Anything else? (optional)" error={errors.notes}>
            <textarea {...text("notes")} rows={3} maxLength={500} className="field h-auto py-3" placeholder="Child seat, luggage, route…" />
          </Field>

          <div className="flex flex-col gap-3 rounded-2xl bg-sunken p-4">
            <label className="flex items-start gap-3">
              <input type="checkbox" checked={f.agree_documents} onChange={(e) => set("agree_documents", e.target.checked)} className="mt-1 size-4 shrink-0 accent-[var(--accent)]" />
              <span className="text-[14px] leading-snug">I’ll show my NIC or passport{f.with_driver ? "" : " and driving licence"} to the owner at pickup, and pay any deposit directly to them.</span>
            </label>
            {errors.agree_documents && <p className="text-[13px] font-medium text-accent-ink">{errors.agree_documents}</p>}
            <label className="flex items-start gap-3">
              <input type="checkbox" checked={f.agree_terms} onChange={(e) => set("agree_terms", e.target.checked)} className="mt-1 size-4 shrink-0 accent-[var(--accent)]" />
              <span className="text-[14px] leading-snug">
                I agree to the <Link href="/terms" className="underline" target="_blank">Terms</Link> and <Link href="/privacy-policy" className="underline" target="_blank">Privacy Policy</Link>, and to renta.lk sharing these details with {listingId ? "this owner" : "matching owners"}.
              </span>
            </label>
            {errors.agree_terms && <p className="text-[13px] font-medium text-accent-ink">{errors.agree_terms}</p>}
          </div>

          <button type="button" onClick={submit} disabled={pending || !codeSent || f.code.length !== 6} className="btn btn-primary">
            {pending && codeSent && <Spinner />} Send request
          </button>
        </div>
      )}
    </div>
  );
}
