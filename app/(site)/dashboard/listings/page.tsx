import Link from "next/link";
import Icon from "@/components/site/Icon";
import { requireUser } from "@/lib/server/auth";
import { getOwnerListings } from "@/lib/server/owner";
import ListingRow from "../ListingRow";

export default async function ListingsPage() {
  const { user } = await requireUser();
  const listings = await getOwnerListings(user.id);

  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="title-2">Listings <span className="text-ink-2">· {listings.length}</span></h2>
        <Link href="/dashboard/listings/new" className="btn btn-primary btn-sm">
          <Icon name="plus" size={16} stroke={2.4} /> Add vehicle
        </Link>
      </div>
      {listings.length === 0 ? (
        <p className="card px-6 py-10 text-center text-[15px] text-ink-2">No listings yet.</p>
      ) : (
        listings.map((l) => <ListingRow key={l.id} listing={l} />)
      )}
    </section>
  );
}
