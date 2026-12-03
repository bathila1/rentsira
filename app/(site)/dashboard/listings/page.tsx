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
        <Notice tone="good" icon="check">Your ad is live. Share it on WhatsApp to get your first calls faster.</Notice>
      )}
      {posted === "review" && (
        <Notice tone="info" icon="bulb">
          Thanks! Your ad is in review{profile?.phone_verified ? " — we’ll have it live shortly." : " — verify your mobile number above and it goes live straight away."}
        </Notice>
      )}
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[20px] font-bold tracking-[-0.02em] sm:text-[24px]">
          Your ads <span className="text-ink-2">· {listings.length}</span>
        </h2>
        <Link href="/get-started" className="btn btn-primary btn-sm">
          <Icon name="plus" size={16} stroke={2.4} /> Post an ad
        </Link>
      </div>
      {listings.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 px-6 py-10 text-center">
          <p className="text-[16px] font-semibold">No ads yet</p>
          <p className="text-[14px] text-ink-2">Post your first ad — it’s free and takes about two minutes.</p>
          <Link href="/get-started" className="btn btn-primary btn-sm mt-1">
            <Icon name="plus" size={16} stroke={2.4} /> Post an ad
          </Link>
        </div>
      ) : (
        listings.map((l) => <ListingRow key={`${l.kind}-${l.id}`} listing={l} />)
      )}
    </section>
  );
}

function Notice({ tone, icon, children }: { tone: "good" | "info"; icon: string; children: React.ReactNode }) {
  const styles = tone === "good" ? "bg-[#dcfce7] text-[#166534]" : "bg-accent-soft text-ink";
  return (
    <p role="status" className={`flex items-start gap-3 rounded-2xl px-4 py-3 text-[14px] leading-snug font-medium ${styles}`}>
      <Icon name={icon} size={20} stroke={2.2} className={`mt-px shrink-0 ${tone === "good" ? "" : "text-accent"}`} />
      <span>{children}</span>
    </p>
  );
}
