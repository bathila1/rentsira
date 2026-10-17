import { notFound, permanentRedirect } from "next/navigation";
import { getListing } from "@/lib/listings";

/**
 * v1 listing URL. Kept only to send visitors and Google to the v2 page with a
 * permanent redirect, which carries the old page's ranking across.
 */
export default async function LegacyListingRedirect({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const listing = await getListing(id.toLowerCase());
  if (!listing) notFound();
  permanentRedirect(listing.url);
}
