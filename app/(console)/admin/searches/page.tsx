import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import { createServiceClient } from "@/lib/server/supabase";
import { getDistrict } from "@/lib/catalog";

const PERIODS = [
  { v: "7", label: "7 days" },
  { v: "30", label: "30 days" },
  { v: "180", label: "6 months" },
];

/** "YYYY-MM-DD" `n` days ago (this page is rendered per request). */
const dayStart = (n: number) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);

type Row = { day: string; query: string; district: string; url: string | null; matched: boolean; results: number | null; count: number; last_seen: string };
type Agg = { query: string; count: number; districts: Map<string, number>; url: string | null; matched: boolean; results: number | null; last: string };

/** What people search for — and what they look for that renta.lk doesn't have yet. */
export default async function AdminSearches({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const days = PERIODS.some((p) => p.v === sp.days) ? Number(sp.days) : 7;
  const since = dayStart(days);
  const { data, error } = await createServiceClient()
    .from("search_log")
    .select("day, query, district, url, matched, results, count, last_seen")
    .gte("day", since)
    .order("count", { ascending: false })
    .limit(5000);

  if (error) {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="title-1">Searches</h1>
        <p className="card px-6 py-10 text-center text-ink-2">Run the <b>20261214_search_log.sql</b> migration in Supabase to start collecting searches.</p>
      </div>
    );
  }

  // One line per phrase, across days and districts; the latest result wins.
  const byQuery = new Map<string, Agg>();
  for (const r of (data ?? []) as Row[]) {
    const a = byQuery.get(r.query) ?? { query: r.query, count: 0, districts: new Map(), url: r.url, matched: r.matched, results: r.results, last: r.last_seen };
    a.count += r.count;
    if (r.district) a.districts.set(r.district, (a.districts.get(r.district) ?? 0) + r.count);
    if (r.last_seen >= a.last) Object.assign(a, { url: r.url, matched: r.matched, results: r.results, last: r.last_seen });
    byQuery.set(r.query, a);
  }
  const all = [...byQuery.values()].sort((x, y) => y.count - x.count);
  const total = all.reduce((s, a) => s + a.count, 0);
  const missing = all.filter((a) => !a.matched || a.results === 0);
  const missingCount = missing.reduce((s, a) => s + a.count, 0);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="title-1">Searches</h1>
        <p className="text-[14px] text-ink-2">What visitors type in the search box. Private: only the words, never who searched.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {PERIODS.map((p) => (
          <Link key={p.v} href={`/admin/searches?days=${p.v}`} className={`chip ${String(days) === p.v ? "chip-active" : ""}`}>{p.label}</Link>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-3">
        <Stat label="Searches" value={total} />
        <Stat label="Different phrases" value={all.length} />
        <Stat label="Found nothing" value={missingCount} alert={missingCount > 0} />
      </div>

      {total === 0 ? (
        <p className="card px-6 py-10 text-center text-ink-2">No searches in this period yet.</p>
      ) : (
        <>
          <Section
            title="Wanted, but not on renta.lk yet"
            hint="People searched for these and found no ads — owners to find, or categories to add."
            rows={missing.slice(0, 50)}
          />
          <Section title="Most searched" hint="The phrases people type most." rows={all.slice(0, 100)} />
        </>
      )}
    </div>
  );
}

function Stat({ label, value, alert }: { label: string; value: number; alert?: boolean }) {
  return (
    <div className="card flex flex-col gap-1 p-4">
      <span className={`text-[24px] font-bold tracking-[-0.03em] tabular-nums ${alert ? "text-accent-ink" : ""}`}>{value.toLocaleString("en-LK")}</span>
      <span className="text-[12.5px] text-ink-2">{label}</span>
    </div>
  );
}

function Section({ title, hint, rows }: { title: string; hint: string; rows: Agg[] }) {
  if (!rows.length) return null;
  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-col gap-0.5">
        <h2 className="title-2">{title}</h2>
        <p className="text-[13.5px] text-ink-2">{hint}</p>
      </div>
      <div className="card divide-y divide-line">
        {rows.map((a) => {
          const top = [...a.districts.entries()].sort((x, y) => y[1] - x[1]).slice(0, 2).map(([d]) => getDistrict(d)?.name ?? d);
          const status = !a.matched ? "no category" : a.results === 0 ? "no ads" : a.results != null ? `${a.results} ads` : "";
          return (
            <div key={a.query} className="flex items-center gap-3 px-4 py-3">
              <span className="min-w-10 rounded-full bg-sunken px-2 py-0.5 text-center text-[12px] font-bold tabular-nums">{a.count}×</span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-[15px] font-semibold">{a.query}</span>
                <span className="truncate text-[12.5px] text-ink-2">{top.length ? `Mostly ${top.join(", ")}` : "All Sri Lanka"}</span>
              </span>
              {status && (
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11.5px] font-semibold ${a.matched && a.results !== 0 ? "bg-[#e7f6ec] text-[#1d6b3a]" : "bg-accent-soft text-accent-ink"}`}>{status}</span>
              )}
              {a.url && (
                <Link href={a.url} target="_blank" className="shrink-0 text-[13px] font-semibold text-accent-ink hover:underline">Open ↗</Link>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
