import { notFound } from "next/navigation";
import { getListing, formatRs } from "@/lib/listings";
import { getItem } from "@/lib/items";
import { listingCard, photoDataUri } from "@/lib/og";

// Share image for one ad, built only from the ad's own data (never from the
// query string), so nobody can make renta.lk render arbitrary text.
export const revalidate = 86400;

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const clean = id.replace(/\.jpe?g$/, "");
  if (!/^[0-9a-f-]{36}$/i.test(clean)) notFound();
  const l = (await getListing(clean)) ?? (await getItem(clean));
  if (!l) notFound();

  const price = l.dailyRate ? `${formatRs(l.dailyRate)}/day` : l.eventRate ? `${formatRs(l.eventRate)}/event` : "Ask the owner";
  return listingCard({
    title: l.title,
    price,
    place: l.town ? `${l.town}, ${l.districtName}` : l.districtName,
    label: l.category.noun,
    photo: await photoDataUri(l.images[0]),
  });
}
