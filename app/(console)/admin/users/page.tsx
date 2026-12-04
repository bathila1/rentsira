import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import { createServiceClient } from "@/lib/server/supabase";
import { updateUser } from "../actions";
import { AdminButton } from "../controls";

export default async function AdminUsers({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireAdmin();
  const q = ((await searchParams).q ?? "").replace(/[^a-z0-9 +]/gi, " ").trim().slice(0, 40);
  const db = createServiceClient();
  let req = db
    .from("profiles")
    .select("id, full_name, phone, phone_verified, user_role, user_status, created_at")
    .order("created_at", { ascending: false })
    .limit(200);
  if (q) req = req.or(`full_name.ilike.%${q}%,phone.ilike.%${q.replace(/\s/g, "")}%`);
  const { data: users } = await req;

  const { data: counts } = await db.from("uploaded_rent_vehicles").select("seller_id").not("seller_id", "is", null);
  const listingCount = new Map<string, number>();
  for (const c of counts ?? []) listingCount.set(c.seller_id, (listingCount.get(c.seller_id) ?? 0) + 1);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="title-1">Users</h1>
        <form><input name="q" defaultValue={q} placeholder="Name or phone" className="field h-10 w-56 text-[14px]" /></form>
      </div>
      <div className="card divide-y divide-line overflow-hidden">
        {(users ?? []).map((u) => (
          <div key={u.id} className="flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-col gap-0.5">
              <span className="flex items-center gap-2 text-[15px] font-semibold">
                {u.full_name || "—"}
                {u.user_role === "admin" && <span className="rounded bg-accent px-1.5 text-[10px] font-bold text-white">ADMIN</span>}
                {u.user_status === "banned" && <span className="rounded bg-ink px-1.5 text-[10px] font-bold text-canvas">BANNED</span>}
              </span>
              <span className="text-[13px] text-ink-2">
                {u.phone ?? "no phone"} {u.phone_verified ? "· verified ✓" : "· unverified"} · {listingCount.get(u.id) ?? 0} listings · joined {u.created_at ? new Date(u.created_at).toLocaleDateString("en-LK", { timeZone: "Asia/Colombo" }) : "—"}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {(listingCount.get(u.id) ?? 0) > 0 && <Link href={`/admin/listings?status=all&owner=${u.id}`} className="btn btn-quiet btn-sm">Listings</Link>}
              {u.phone_verified
                ? <AdminButton label="Unverify phone" action={updateUser.bind(null, u.id, { phone_verified: false })} />
                : <AdminButton label="Mark verified" action={updateUser.bind(null, u.id, { phone_verified: true })} />}
              {u.user_status === "banned"
                ? <AdminButton label="Unban" action={updateUser.bind(null, u.id, { user_status: "standard" })} />
                : u.user_role !== "admin" && <AdminButton tone="danger" label="Ban" confirm="Ban & hide listings" action={updateUser.bind(null, u.id, { user_status: "banned" })} />}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
