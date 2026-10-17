import { requireAdmin } from "@/lib/server/auth";
import { createServiceClient } from "@/lib/server/supabase";
import { ProductEditor } from "../controls";

export default async function AdminProducts() {
  await requireAdmin();
  const { data } = await createServiceClient()
    .from("products")
    .select("code, kind, name, description, price_lkr, duration_hours, active")
    .order("sort");

  return (
    <div className="flex flex-col gap-6">
      <h1 className="title-1">Prices</h1>
      <p className="-mt-3 text-[14px] text-ink-2">What owners pay to bump or feature a listing. Changes apply to new checkouts immediately.</p>
      {(data ?? []).map((p) => (
        <ProductEditor key={p.code} product={{ ...p, price_lkr: Number(p.price_lkr) }} />
      ))}
    </div>
  );
}
