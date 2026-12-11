import type { Category, District, Section } from "@/lib/catalog";
import { formatRs } from "@/lib/listings";

/**
 * Copy for portal and city pages.
 *
 * Headings mirror how people search ("Car for Rent in Kandy"), and every page
 * gets body text and FAQs built from its own live numbers, so no two pages are
 * near-duplicates of each other.
 */

export function pageTitle(c: Category, d: District | null, minRate: number | null) {
  const place = d ? d.name : "Sri Lanka";
  const price = minRate ? ` — from ${formatRs(minRate)}/day` : " — Daily & Monthly Rates";
  return `${c.noun} for Rent in ${place}${price}`;
}

export function pageDescription(c: Category, d: District | null, count: number, minRate: number | null) {
  const place = d ? d.name : "Sri Lanka";
  const lead =
    count > 0
      ? `${count} ${count === 1 ? c.noun.toLowerCase() : c.plural.toLowerCase()} for rent in ${place}${minRate ? ` from ${formatRs(minRate)} a day` : ""}.`
      : `${c.plural} for rent in ${place}.`;
  return `${lead} ${c.tagline} Contact the owner directly — no booking fee.`;
}

export function pageIntro(c: Category, d: District | null) {
  const place = d ? d.name : "anywhere in Sri Lanka";
  if (c.kind === "item") {
    return `Find ${c.plural.toLowerCase()} for rent ${d ? `in ${d.name}` : "across Sri Lanka"} from local owners. Compare daily prices, see who delivers, then call or WhatsApp the owner directly.`;
  }
  if (c.slug === "wedding-car-rent") {
    return `Find a decorated wedding car in ${place}. Compare luxury and classic cars, check package prices, then call or WhatsApp the owner to confirm your date.`;
  }
  return `Compare ${c.plural.toLowerCase()} for rent ${d ? `in ${d.name}` : "across Sri Lanka"} from local owners. Every listing shows the daily rate up front — call or WhatsApp the owner to book.`;
}

export function buildFaqs(c: Category, d: District | null, minRate: number | null) {
  const noun = c.noun.toLowerCase();
  const place = d ? d.name : "Sri Lanka";

  if (c.kind === "item") {
    return [
      {
        q: `How much does it cost to rent a ${noun} in ${place}?`,
        a: minRate
          ? `${c.plural} in ${place} start from around ${formatRs(minRate)} per day on renta.lk. Prices depend on the size, brand and how long you need it — ask owners about weekend and event rates.`
          : `Prices depend on the size, brand and how long you need it. Many owners offer a cheaper rate for weekends, events or longer rentals.`,
      },
      {
        q: `Can the ${noun} be delivered?`,
        a: `Many owners in ${place} deliver and collect for a small fee. Each ad says whether delivery is available — confirm the charge and timing when you call.`,
      },
      {
        q: "Do I need to pay a deposit?",
        a: "Most owners ask for a refundable deposit or your NIC at pickup, returned when the item comes back in good condition. Agree it with the owner before you collect.",
      },
      {
        q: "Is there a booking fee?",
        a: "No. renta.lk puts you in touch with the owner directly. You agree the price, dates and deposit with them, and we add nothing on top.",
      },
    ];
  }

  if (c.slug === "wedding-car-rent") {
    return [
      {
        q: `How much does a wedding car cost in ${place}?`,
        a: minRate
          ? `Wedding cars on renta.lk in ${place} start from ${formatRs(minRate)}. Most owners quote a package of a few hours that includes the chauffeur and decoration — confirm what’s included when you call.`
          : `Most owners quote a package of a few hours that includes the chauffeur and decoration. Prices depend on the car and the hours you need.`,
      },
      {
        q: "Is decoration included?",
        a: "Many owners include ribbons and flowers. Ask the owner what the package covers and whether you can choose colours to match your theme.",
      },
      {
        q: "How early should I book?",
        a: "Popular cars go quickly during wedding season. Contact owners as soon as your date is fixed, and confirm the booking in writing on WhatsApp.",
      },
      {
        q: "Do I pay renta.lk?",
        a: "No. You agree the price with the owner and pay them directly. renta.lk is free for renters.",
      },
    ];
  }

  return [
    {
      q: `How much does it cost to rent a ${noun} in ${place}?`,
      a: minRate
        ? `${c.plural} in ${place} start from around ${formatRs(minRate)} per day on renta.lk. The price depends on the model, the year, whether you need a driver and how long you rent for — weekly and monthly rates work out cheaper per day.`
        : `Prices depend on the model, the year, whether you need a driver and how long you rent for. Weekly and monthly rates usually work out cheaper per day.`,
    },
    {
      q: `Can I rent a ${noun} with a driver in ${place}?`,
      a: `Yes. Many owners offer their ${noun} with a driver, which is the usual choice for weddings, airport transfers and long trips. Each listing says whether it’s with a driver, without a driver, or both.`,
    },
    {
      q: `What documents do I need to rent a ${noun} in Sri Lanka?`,
      a: "To drive it yourself (without a driver) you need a valid Sri Lankan driving licence — or, for visitors, an International Driving Permit with an AA Ceylon recognition permit — plus your NIC or passport. Most owners also take a refundable deposit at pickup.",
    },
    {
      q: "Is there a booking fee?",
      a: "No. renta.lk puts you in touch with the owner directly. You agree the price, dates and deposit with them, and we add nothing on top.",
    },
  ];
}

// ─── Section pages (/camping-gear, /vehicles, …) ──────────────

export function sectionTitle(s: Section, minRate: number | null) {
  const price = minRate ? ` — from ${formatRs(minRate)}/day` : "";
  return s.slug === "vehicles"
    ? `Vehicles for Rent in Sri Lanka — Cars, Vans & Wedding Cars${price}`
    : `${s.noun} for Rent in Sri Lanka — ${s.examples.replace(/ · /g, ", ")}${price}`;
}

export function sectionDescription(s: Section, count: number) {
  const lead = count > 0 ? `${count} listed now. ` : "";
  return `${lead}${s.tagline} Rent from local owners anywhere in Sri Lanka and contact them directly — no booking fee.`;
}
