import { requireAdmin } from "@/lib/server/auth";
import { createServiceClient } from "@/lib/server/supabase";

export default async function AdminAudit() {
  await requireAdmin();
  const { data } = await createServiceClient()
    .from("audit_log")
    .select("id, actor_id, action, entity, entity_id, detail, created_at")
    .order("created_at", { ascending: false })
    .limit(300);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="title-1">Audit log</h1>
      <div className="card divide-y divide-line overflow-hidden text-[13px]">
        {(data ?? []).length === 0 && <p className="px-5 py-8 text-center text-ink-2">Nothing logged yet.</p>}
        {(data ?? []).map((a) => (
          <div key={a.id} className="flex flex-col gap-0.5 px-5 py-3 sm:flex-row sm:justify-between sm:gap-4">
            <span className="min-w-0">
              <strong>{a.action}</strong> <span className="text-ink-2">{a.entity} {a.entity_id}</span>
              {a.detail && Object.keys(a.detail).length > 0 && (
                <span className="block truncate font-mono text-[12px] text-ink-2">{JSON.stringify(a.detail)}</span>
              )}
            </span>
            <span className="shrink-0 text-ink-2">
              {new Date(a.created_at).toLocaleString("en-LK", { timeZone: "Asia/Colombo", dateStyle: "short", timeStyle: "medium" })}
              {a.actor_id ? ` · ${a.actor_id.slice(0, 8)}` : " · system"}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
