import Link from "next/link";
import Icon from "@/components/site/Icon";
import { requireUser } from "@/lib/server/auth";
import { getAllOwnerAds } from "@/lib/server/owner";
import ListingRow from "../ListingRow";

export default async function ListingsPage({ searchParams }: { searchParams: Promise<{ posted?: string }> }) {
  const { posted } = await searchParams;
  const { user, profile } = await requireUser();
  const listings = await getAllOwnerAds(user.id);

  return (
    <section className="flex flex-col gap-4">
      {posted === "live" && (
        <p role="status" className="rounded-2xl bg-[#e9f8ef] px-4 py-3 text-[14px] font-medium text-[#146c38] dark:bg-[#0f2a1b] dark:text-[#6fdc9c]">
          Your ad is live. Share it on WhatsApp to get your first calls faster.
        </p>
      )}
      {posted === "review" && (
        <p role="status" className="rounded-2xl bg-sunken px-4 py-3 text-[14px] font-medium">
          Thanks! Your ad is in review{profile?.phone_verified ? "" : " — verify your mobile number above and it goes live straight away"}.
        </p>
      )}
      <div className="flex items-center justify-between gap-3">
        <h2 className="title-2">Your ads <span className="text-ink-2">· {listings.length}</span></h2>
        <Link href="/get-started" className="btn btn-primary btn-sm">
          <Icon name="plus" size={16} stroke={2.4} /> Post an ad
        </Link>
      </div>
      {listings.length === 0 ? (
        <p className="card px-6 py-10 text-center text-[15px] text-ink-2">No ads yet.</p>
      ) : (
        listings.map((l) => <ListingRow key={`${l.kind}-${l.id}`} listing={l} />)
      )}
    </section>
  );
}
