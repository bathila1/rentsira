import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import { createServiceClient } from "@/lib/server/supabase";
import ListingForm from "@/app/(site)/dashboard/ListingForm";

/** Post a vehicle ad for a customer who sent you their photos. */
export default async function AdminNewListing({ searchParams }: { searchParams: Promise<{ business?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const { data } = await createServiceClient().from("businesses").select("id, name").in("status", ["active", "pending"]).order("name");
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
      <div className="flex flex-col gap-1">
        <Link href="/admin/listings" className="text-[13px] text-ink-2 hover:text-ink">← Vehicle ads</Link>
        <h1 className="title-1">Post for a customer</h1>
        <p className="text-[14px] text-ink-2">
          Add their photos and details. We text them a link: the ad goes live when they tap <b>Publish</b>. If they ever sign
          up with the same number, the ad moves into their own dashboard.
        </p>
      </div>
      <ListingForm id={null} assisted={{ businesses: data ?? [], businessId: sp.business ?? null }} />
    </div>
  );
}
