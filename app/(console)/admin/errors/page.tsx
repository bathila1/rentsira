import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import { createServiceClient } from "@/lib/server/supabase";
import { deleteErrors, setErrorResolved } from "../actions";
import { AdminButton } from "../controls";

const TABS = [
  { v: "open", label: "Open" },
  { v: "fixed", label: "Fixed" },
  { v: "all", label: "All" },
];

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-LK", { timeZone: "Asia/Colombo", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

/** "Mozilla/5.0 (iPhone; …) … Safari" → "iPhone · Safari" */
function device(ua: string | null) {
  if (!ua) return "";
  const d = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? "Android" : /Windows/.test(ua) ? "Windows" : /Mac OS X/.test(ua) ? "Mac" : "";
  const b = /SamsungBrowser/.test(ua) ? "Samsung Internet" : /EdgA?\//.test(ua) ? "Edge" : /FBAN|FBAV/.test(ua) ? "Facebook app" : /Instagram/.test(ua) ? "Instagram app" : /CriOS|Chrome\//.test(ua) ? "Chrome" : /Firefox|FxiOS/.test(ua) ? "Firefox" : /Safari/.test(ua) ? "Safari" : /bot|crawl|spider/i.test(ua) ? "bot" : "";
  return [d, b].filter(Boolean).join(" · ");
}

/** Problems real visitors hit — server crashes and errors in their browsers. */
export default async function AdminErrors({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const status = TABS.some((t) => t.v === sp.status) ? sp.status! : "open";
  let req = createServiceClient().from("error_log").select("*").order("last_seen", { ascending: false }).limit(200);
  if (status === "open") req = req.is("resolved_at", null);
  if (status === "fixed") req = req.not("resolved_at", "is", null);
  const { data, error } = await req;

  if (error) {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="title-1">Errors</h1>
        <p className="card px-6 py-10 text-center text-ink-2">Run the <b>20261212_error_log.sql</b> migration in Supabase to switch error logging on.</p>
      </div>
    );
  }
  const rows = data ?? [];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="title-1">Errors</h1>
        <p className="text-[14px] text-ink-2">
          Problems visitors hit. New ones (and ones that come back after you mark them fixed) alert your phone. Repeats are grouped.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {TABS.map((t) => (
          <Link key={t.v} href={`/admin/errors?status=${t.v}`} className={`chip ${status === t.v ? "chip-active" : ""}`}>{t.label}</Link>
        ))}
        {status === "fixed" && rows.length > 0 && (
          <span className="ml-auto"><AdminButton tone="danger" label="Delete all fixed" confirm="Delete them?" action={deleteErrors.bind(null, "fixed")} /></span>
        )}
      </div>

      {rows.length === 0 && (
        <p className="card px-6 py-10 text-center text-ink-2">{status === "open" ? "No open errors. 🎉" : "Nothing here."}</p>
      )}

      {rows.map((e) => (
        <article key={e.id} className="card flex flex-col gap-3 p-4 sm:p-5">
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
            <span className={`rounded-full px-2 py-0.5 ${e.source === "server" ? "bg-ink text-canvas" : "bg-[#e8f1ff] text-[#1d5fd1]"}`}>{e.source === "server" ? "server" : "visitor’s browser"}</span>
            {e.kind && <span className="rounded-full bg-sunken px-2 py-0.5">{e.kind}</span>}
            <span className={`rounded-full px-2 py-0.5 ${e.count > 1 ? "bg-accent-soft text-accent-ink" : "bg-sunken"}`}>{e.count}×</span>
            {e.resolved_at && <span className="rounded-full bg-[#e7f6ec] px-2 py-0.5 text-[#1d6b3a]">fixed {when(e.resolved_at)}</span>}
          </div>
          <p className="text-[15px] font-semibold break-words">{e.message}</p>
          <dl className="grid gap-x-6 gap-y-1 text-[13px] text-ink-2 sm:grid-cols-2">
            {e.path && <div><dt className="inline">Page: </dt><dd className="inline font-medium text-ink">{e.path}</dd></div>}
            {e.route && <div><dt className="inline">Code: </dt><dd className="inline font-mono text-[12px]">{e.route}</dd></div>}
            <div><dt className="inline">Last: </dt><dd className="inline">{when(e.last_seen)}</dd></div>
            <div><dt className="inline">First: </dt><dd className="inline">{when(e.first_seen)}</dd></div>
            {e.user_agent && <div><dt className="inline">Device: </dt><dd className="inline">{device(e.user_agent) || "unknown"}</dd></div>}
            {e.user_id && <div><dt className="inline">Signed-in user: </dt><dd className="inline"><Link href={`/admin/listings?owner=${e.user_id}`} className="text-accent-ink hover:underline">their ads</Link></dd></div>}
            {e.digest && <div><dt className="inline">Digest: </dt><dd className="inline font-mono text-[12px]">{e.digest}</dd></div>}
          </dl>
          {e.stack && (
            <details className="rounded-xl bg-sunken px-3 py-2">
              <summary className="cursor-pointer text-[13px] font-medium text-ink-2">Technical details</summary>
              <pre className="mt-2 max-h-72 overflow-auto text-[11.5px] leading-relaxed whitespace-pre-wrap">{e.stack}</pre>
            </details>
          )}
          <div className="flex flex-wrap gap-2">
            {e.resolved_at ? (
              <AdminButton label="Reopen" action={setErrorResolved.bind(null, e.id, false)} />
            ) : (
              <AdminButton tone="primary" label="Mark fixed" action={setErrorResolved.bind(null, e.id, true)} />
            )}
            <AdminButton tone="danger" label="Delete" confirm="Confirm delete" action={deleteErrors.bind(null, e.id)} />
          </div>
        </article>
      ))}
    </div>
  );
}
