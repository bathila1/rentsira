import { requireUser } from "@/lib/server/auth";
import ListingForm from "../../ListingForm";

export default async function NewListingPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  // ?type=wedding comes from the Wedding Collection's "List your wedding car".
  const wedding = (await searchParams).type === "wedding";
  const { profile } = await requireUser(`/dashboard/listings/new${wedding ? "?type=wedding" : ""}`);
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <h1 className="sr-only">{wedding ? "List your wedding car" : "Post a vehicle"}</h1>
      <ListingForm
        id={null}
        initial={wedding ? { type: "Wedding Hire", with_driver: true, driver_mode: "driver" } : undefined}
        profile={{ name: profile?.full_name ?? "", phone: profile?.phone ?? "" }}
      />
    </div>
  );
}
