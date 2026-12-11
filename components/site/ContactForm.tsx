"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Alert, Field, Spinner, useTurnstile } from "./forms";
import Icon from "./Icon";
import { sendContactMessage } from "@/app/(site)/contact/actions";

const MAX = 500;

/** Short labels for tap-chips; `?topic=<key>` pre-selects one (footer "Advertise with us"). */
const TOPICS = [
  { key: "general", label: "General question" },
  { key: "my-ad", label: "My ad or account" },
  { key: "advertising", label: "Advertising" },
  { key: "problem", label: "Report a problem" },
  { key: "partnership", label: "Partnership" },
  { key: "other", label: "Other" },
] as const;

export default function ContactForm() {
  const params = useSearchParams();
  const preset = TOPICS.find((t) => t.key === params.get("topic"))?.label ?? "";
  const [form, setForm] = useState({ name: "", email: "", phone: "", topic: preset, message: "" });
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");
  const human = useTurnstile();
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.topic) return setError("Choose what it’s about.");
    setError("");
    setStatus("sending");
    try {
      const r = await sendContactMessage(form, await human.take());
      if (!r.ok) {
        setError(r.error);
        setStatus("idle");
        return;
      }
      setStatus("sent");
    } catch {
      setError("Something went wrong. Please try again, or message us on WhatsApp.");
      setStatus("idle");
    }
  }

  if (status === "sent") {
    return (
      <div className="card flex flex-col items-center gap-3 p-8 text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-[#e9f8ef] text-[#146c38]">
          <Icon name="check" size={28} stroke={2.4} />
        </span>
        <h3 className="text-[19px] font-semibold">Message sent</h3>
        <p className="max-w-sm text-[15px] text-ink-2">
          Thanks, {form.name.split(" ")[0]}. We’ll reply to {form.email} within 24 hours.
        </p>
        <button
          type="button"
          className="btn btn-quiet mt-2"
          onClick={() => {
            setForm({ name: "", email: "", phone: "", topic: "", message: "" });
            setStatus("idle");
          }}
        >
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="card flex flex-col gap-4 p-5 sm:p-6">
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-[13px] font-medium text-ink-2">What’s it about?</legend>
        <div className="flex flex-wrap gap-2">
          {TOPICS.map((t) => (
            <button
              key={t.key}
              type="button"
              aria-pressed={form.topic === t.label}
              onClick={() => setForm((f) => ({ ...f, topic: t.label }))}
              className={`chip ${form.topic === t.label ? "chip-active" : ""}`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Your name">
          <input className="field" value={form.name} onChange={set("name")} required minLength={2} maxLength={80} autoComplete="name" />
        </Field>
        <Field label="Email">
          <input className="field" type="email" value={form.email} onChange={set("email")} required maxLength={254} autoComplete="email" inputMode="email" />
        </Field>
      </div>
      <Field label="Phone (optional)">
        <input className="field" type="tel" value={form.phone} onChange={set("phone")} maxLength={20} autoComplete="tel" inputMode="tel" placeholder="07X XXX XXXX" />
      </Field>
      <Field label="Message" hint={`${form.message.length} / ${MAX}`}>
        <textarea
          className="field h-auto min-h-[130px] resize-y py-3"
          value={form.message}
          onChange={set("message")}
          required
          minLength={5}
          maxLength={MAX}
          rows={5}
        />
      </Field>

      {human.widget}
      {error && <Alert>{error}</Alert>}

      <button type="submit" className="btn btn-primary h-12" disabled={status === "sending" || !human.ready}>
        {status === "sending" ? (
          <>
            <Spinner /> Sending…
          </>
        ) : (
          "Send message"
        )}
      </button>
    </form>
  );
}
