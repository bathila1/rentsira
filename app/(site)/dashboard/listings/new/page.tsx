import { requireUser } from "@/lib/server/auth";
import ListingForm from "../../ListingForm";

export default async function NewListingPage() {
  const { profile } = await requireUser("/dashboard/listings/new");
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <h1 className="sr-only">Post a vehicle</h1>
      <ListingForm id={null} profile={{ name: profile?.full_name ?? "", phone: profile?.phone ?? "" }} />
    </div>
  );
}
