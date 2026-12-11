import Icon, { WhatsAppIcon } from "./Icon";
import { getOwnerContact, toWhatsAppNumber, type Listing } from "@/lib/listings";
import { absoluteUrl } from "@/utils/seo";

/**
 * "Call" and "WhatsApp" straight from a listing card, so renters reach the
 * owner directly instead of renta.lk's own help number.
 *
 * Costs no database read per card: owner contacts come from the cached owner
 * directory (lib/listings.ts), shared by every page.
 *
 * Rendered as a sibling of the card's link (never inside it: a link inside a
 * link is invalid HTML).
 */
export default async function CardContact({
  listing: l,
  variant = "full",
  className = "",
}: {
  listing: Listing;
  /** "full": two labelled buttons. "icons": two round buttons, for compact rows. */
  variant?: "full" | "icons";
  className?: string;
}) {
  const owner = await getOwnerContact(l).catch(() => null);
  const phone = owner?.phone?.replace(/[^\d+]/g, "") || null;
  const wa = toWhatsAppNumber(owner?.whatsapp ?? null);
  if (!phone && !wa) return null;

  const waHref = wa
    ? `https://wa.me/${wa}?text=${encodeURIComponent(`Hi! I saw your ${l.title} on renta.lk (${absoluteUrl(l.url)}). Is it available?`)}`
    : null;
  const who = owner?.name && owner.name !== "Owner" ? owner.name : "the owner";

  if (variant === "icons") {
    return (
      <div className={`flex gap-2 ${className}`}>
        {phone && (
          <a href={`tel:${phone}`} aria-label={`Call ${who} about ${l.title}`} title={`Call ${who}`} className="btn btn-quiet size-9 rounded-full px-0">
            <Icon name="phone" size={16} stroke={2} />
          </a>
        )}
        {waHref && (
          <a href={waHref} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp ${who} about ${l.title}`} title={`WhatsApp ${who}`} className="btn btn-whatsapp size-9 rounded-full px-0">
            <WhatsAppIcon size={16} />
          </a>
        )}
      </div>
    );
  }

  return (
    <div className={`flex gap-2 ${className}`}>
      {phone && (
        <a href={`tel:${phone}`} aria-label={`Call ${who} about ${l.title}`} className="btn btn-quiet h-10 flex-1 gap-1.5 px-3 text-[14px]">
          <Icon name="phone" size={16} stroke={2} /> Call
        </a>
      )}
      {waHref && (
        <a href={waHref} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp ${who} about ${l.title}`} className="btn btn-whatsapp h-10 flex-1 gap-1.5 px-3 text-[14px]">
          <WhatsAppIcon size={16} /> WhatsApp
        </a>
      )}
    </div>
  );
}
