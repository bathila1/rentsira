import { requireAdmin } from "@/lib/server/auth";
import { createServiceClient } from "@/lib/server/supabase";

type Message = { id: string | number; name: string; email: string; phone: string | null; topic: string; message: string; created_at?: string };

/** Contact form messages (renta.lk/contact), newest first. */
export default async function AdminMessages() {
  await requireAdmin();
  const { data, error } = await createServiceClient()
    .from("contact_messages")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);
  const rows = (data ?? []) as Message[];

  return (
    <div className="flex flex-col gap-6">
      <h1 className="title-1">Contact messages</h1>
      {error && <p className="card px-5 py-4 text-[14px] text-accent-ink">Couldn’t load messages: {error.message}</p>}
      <div className="card divide-y divide-line overflow-hidden">
        {!error && rows.length === 0 && <p className="px-5 py-8 text-center text-[14px] text-ink-2">No messages yet.</p>}
        {rows.map((m) => (
          <article key={m.id} className="flex flex-col gap-1.5 px-5 py-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-[15px] font-semibold">
                {m.name} <span className="font-normal text-ink-2">· {m.topic}</span>
              </p>
              {m.created_at && (
                <span className="text-[12px] text-ink-2">
                  {new Date(m.created_at).toLocaleString("en-LK", { timeZone: "Asia/Colombo", dateStyle: "medium", timeStyle: "short" })}
                </span>
              )}
            </div>
            <p className="text-[13px] text-ink-2">
              <a href={`mailto:${m.email}`} className="font-medium text-accent-ink hover:underline">{m.email}</a>
              {m.phone && (
                <>
                  {" · "}
                  <a href={`tel:${m.phone}`} className="hover:underline">{m.phone}</a>
                </>
              )}
            </p>
            <p className="whitespace-pre-wrap text-[14px] leading-relaxed">{m.message}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
