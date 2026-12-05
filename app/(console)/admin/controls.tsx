"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Spinner } from "@/components/site/forms";
import { moderateBusiness, moderateItem, moderateListing, reviewItemType, updateProduct, updateSettings } from "./actions";

type Result = { ok: boolean; error?: string };

/** Runs a bound server action. `confirm` asks for a second click first. */
export function AdminButton({
  action,
  label,
  tone = "quiet",
  confirm,
  redirectTo,
}: {
  action: () => Promise<Result>;
  label: string;
  tone?: "quiet" | "primary" | "danger";
  confirm?: string;
  /** Where to go after it worked (e.g. back to the list after a delete). */
  redirectTo?: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [armed, setArmed] = useState(false);
  const [error, setError] = useState("");
  const cls = tone === "primary" ? "btn-primary" : tone === "danger" ? "bg-accent text-white" : "btn-quiet";

  return (
    <span className="inline-flex flex-col">
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          if (confirm && !armed) return setArmed(true);
          start(async () => {
            setError("");
            const r = await action();
            setArmed(false);
            if (!r.ok) setError(r.error ?? "Failed");
            else if (redirectTo) return router.replace(redirectTo);
            router.refresh();
          });
        }}
        className={`btn btn-sm ${cls}`}
      >
        {pending && <Spinner />} {armed ? confirm : label}
      </button>
      {error && <span role="alert" className="mt-1 text-[12px] text-accent-ink">{error}</span>}
    </span>
  );
}

export function RejectForm({ listingId, kind = "vehicle" }: { listingId: string; kind?: "vehicle" | "item" | "business" }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [pending, start] = useTransition();
  if (!open) return <button type="button" onClick={() => setOpen(true)} className="btn btn-quiet btn-sm">Reject…</button>;
  return (
    <form
      className="flex w-full gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          await (kind === "item" ? moderateItem : kind === "business" ? moderateBusiness : moderateListing)(listingId, "reject", reason);
          setOpen(false);
          router.refresh();
        });
      }}
    >
      <input autoFocus value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} placeholder="Reason shown to the owner" className="field h-10 flex-1 text-[14px]" />
      <button type="submit" disabled={pending} className="btn btn-sm bg-accent text-white">{pending && <Spinner />} Reject</button>
      <button type="button" disabled={pending} onClick={() => { setOpen(false); setReason(""); }} className="btn btn-quiet btn-sm">Cancel</button>
    </form>
  );
}

type Product = { code: string; kind: string; name: string; description: string; price_lkr: number; duration_hours: number; active: boolean };

export function ProductEditor({ product }: { product: Product }) {
  const router = useRouter();
  const [f, setF] = useState(product);
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  return (
    <form
      className="card grid gap-3 p-5 sm:grid-cols-[1.4fr_2fr_0.8fr_0.8fr_auto] sm:items-end"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await updateProduct(product.code, f);
          setMsg(r.ok ? "Saved" : r.error);
          router.refresh();
        });
      }}
    >
      <label className="flex flex-col gap-1 text-[12px] text-ink-2">Name<input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className="field h-10 text-[14px]" /></label>
      <label className="flex flex-col gap-1 text-[12px] text-ink-2">Description<input value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} className="field h-10 text-[14px]" /></label>
      <label className="flex flex-col gap-1 text-[12px] text-ink-2">Price (Rs)<input inputMode="numeric" value={f.price_lkr} onChange={(e) => setF({ ...f, price_lkr: Number(e.target.value.replace(/\D/g, "")) })} className="field h-10 text-[14px]" /></label>
      <label className="flex flex-col gap-1 text-[12px] text-ink-2">Hours<input inputMode="numeric" value={f.duration_hours} onChange={(e) => setF({ ...f, duration_hours: Number(e.target.value.replace(/\D/g, "")) })} className="field h-10 text-[14px]" /></label>
      <div className="flex items-center gap-3">
        <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} className="accent-[var(--accent)]" /> On sale</label>
        <button type="submit" disabled={pending} className="btn btn-primary btn-sm">{pending && <Spinner />} Save</button>
      </div>
      {msg && <p className="text-[12px] text-ink-2 sm:col-span-5">{product.code} · {msg}</p>}
    </form>
  );
}

export function SettingsForm({ initial, payhereConfigured }: { initial: { payments_enabled: boolean; payhere_mode: "sandbox" | "live"; free_bump_enabled: boolean }; payhereConfigured: boolean }) {
  const router = useRouter();
  const [f, setF] = useState(initial);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await updateSettings(f);
          setMsg({ ok: r.ok, text: r.ok ? "Settings saved." : r.error });
          router.refresh();
        });
      }}
    >
      {msg && <p role="status" className={`rounded-2xl px-4 py-3 text-[14px] ${msg.ok ? "bg-sunken" : "bg-accent-soft text-accent-ink"}`}>{msg.text}</p>}
      <div className="card divide-y divide-line">
        <Toggle checked={f.payments_enabled} onChange={(v) => setF({ ...f, payments_enabled: v })} label="Online payments (PayHere)" hint={payhereConfigured ? "Owners can pay for bumps and featured placements." : "Add PayHere keys to the server environment to enable."} />
        <div className="flex items-center justify-between gap-4 px-5 py-4">
          <span className="flex flex-col"><span className="text-[15px] font-semibold">PayHere mode</span><span className="text-[13px] text-ink-2">Sandbox uses test cards. Live takes real money.</span></span>
          <select value={f.payhere_mode} onChange={(e) => setF({ ...f, payhere_mode: e.target.value as "sandbox" | "live" })} className="field h-10 w-36 text-[14px]">
            <option value="sandbox">Sandbox</option>
            <option value="live">Live</option>
          </select>
        </div>
        <Toggle checked={f.free_bump_enabled} onChange={(v) => setF({ ...f, free_bump_enabled: v })} label="Free bumps" hint="Owners can bump a listing free once every 6 hours." />
      </div>
      <button type="submit" disabled={pending} className="btn btn-primary self-end">{pending && <Spinner />} Save settings</button>
    </form>
  );
}

function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint: string }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 px-5 py-4">
      <span className="flex flex-col"><span className="text-[15px] font-semibold">{label}</span><span className="text-[13px] text-ink-2">{hint}</span></span>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-1 size-5 accent-[var(--accent)]" />
    </label>
  );
}

type TypeOption = { slug: string; noun: string; section: string };

/** One owner-suggested item type: approve (with edits), merge, or reject. */
export function ItemTypeReview({
  type,
  sections,
  existing,
}: {
  type: { id: string; noun: string; plural: string; section: string; waiting: number; suggestedBy: string };
  sections: { slug: string; name: string }[];
  existing: TypeOption[];
}) {
  const router = useRouter();
  const [noun, setNoun] = useState(type.noun);
  const [plural, setPlural] = useState(type.plural);
  const [section, setSection] = useState(type.section);
  const [synonyms, setSynonyms] = useState("");
  const [into, setInto] = useState("");
  const [reason, setReason] = useState("");
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();

  const run = (input: Parameters<typeof reviewItemType>[1]) =>
    start(async () => {
      setMsg("");
      const r = await reviewItemType(type.id, input);
      if (!r.ok) setMsg(r.error);
      router.refresh();
    });

  const slug = `${noun.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-rent`;

  return (
    <article className="card flex flex-col gap-4 p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-[17px] font-semibold">“{type.noun}”</h3>
        <span className="text-[13px] text-ink-2">
          {type.waiting} ad{type.waiting === 1 ? "" : "s"} waiting · suggested by {type.suggestedBy}
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-4">
        <label className="flex flex-col gap-1 text-[12px] text-ink-2">Name<input value={noun} onChange={(e) => setNoun(e.target.value)} maxLength={40} className="field h-10 text-[14px]" /></label>
        <label className="flex flex-col gap-1 text-[12px] text-ink-2">Plural<input value={plural} onChange={(e) => setPlural(e.target.value)} maxLength={44} className="field h-10 text-[14px]" /></label>
        <label className="flex flex-col gap-1 text-[12px] text-ink-2">Section
          <select value={section} onChange={(e) => setSection(e.target.value)} className="field h-10 text-[14px]">
            {sections.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-[12px] text-ink-2">Other spellings (comma)<input value={synonyms} onChange={(e) => setSynonyms(e.target.value)} placeholder="bouncer, jumping castle" className="field h-10 text-[14px]" /></label>
      </div>
      <p className="-mt-2 text-[12px] text-ink-2">New page: <code>/{slug}</code> and <code>/{slug}/[district]</code></p>

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" disabled={pending} onClick={() => run({ decision: "approve", noun, plural, section, synonyms })} className="btn btn-primary btn-sm">
          {pending && <Spinner />} Approve as new type
        </button>
        <span className="mx-1 text-[13px] text-ink-2">or</span>
        <select value={into} onChange={(e) => setInto(e.target.value)} className="field h-10 w-56 text-[14px]">
          <option value="">Merge into existing…</option>
          {existing.map((t) => <option key={t.slug} value={t.slug}>{t.noun} ({t.section})</option>)}
        </select>
        <button type="button" disabled={pending || !into} onClick={() => run({ decision: "merge", into })} className="btn btn-quiet btn-sm">Merge</button>
      </div>

      <div className="flex flex-wrap gap-2">
        <input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} placeholder="Reason if rejecting (shown to the owner)" className="field h-10 flex-1 text-[14px]" />
        <button type="button" disabled={pending} onClick={() => run({ decision: "reject", reason })} className="btn btn-sm bg-accent text-white">Reject</button>
      </div>
      {msg && <p role="alert" className="text-[13px] text-accent-ink">{msg}</p>}
    </article>
  );
}
