import "server-only";
import { absoluteUrl } from "@/utils/seo";
import { categoriesInSection, cityPath, DISTRICTS, SECTIONS } from "@/lib/catalog";
import { countFor, driverLabel, findListings, formatRs, getInventory, minRateFor, type Listing } from "@/lib/listings";
import { findItems } from "@/lib/items";
import { getApprovedItemTypes } from "@/lib/item-types";
import { settingsData } from "@/settings";

/**
 * /llms.txt and /llms-full.txt — the site explained in plain Markdown for AI
 * assistants (the llmstxt.org convention). Written as facts an assistant can
 * quote: what renta.lk is, how renting works, every category with live counts
 * and starting prices, and (full version) every live ad with its price and link.
 */
/** Owner-written text goes into Markdown: drop characters that could forge links or headings. */
const md = (s: string) => s.replace(/[[\]()<>`*_#|\\\r\n]/g, " ").replace(/\s+/g, " ").trim().slice(0, 100);

export async function buildLlmsTxt({ full }: { full: boolean }): Promise<string> {
  const [inv, approved] = await Promise.all([getInventory(), getApprovedItemTypes()]);
  const lines: string[] = [];
  const out = (s = "") => lines.push(s);

  out("# renta.lk");
  out();
  out("> renta.lk is Sri Lanka’s rental marketplace. People rent vehicles (cars, vans, wedding cars, buses, bikes, tuk-tuks, lorries) and items (camping gear, BBQ and party machines, sound systems, event and wedding items, cameras, tools, electronics, sports gear, baby items, clothing and costumes, musical instruments) directly from local owners in all 25 districts of Sri Lanka.");
  out();
  out("Key facts:");
  out("- Renters contact the owner directly by phone or WhatsApp. There is no booking fee and no commission; price, dates and any deposit are agreed with the owner.");
  out("- Renters do not need an account. Owners post ads for free; owners can optionally pay to boost an ad.");
  out("- Prices are in Sri Lankan rupees (LKR), usually per day; some items are priced per event or per week.");
  out("- For self-drive vehicles, renters need a Sri Lankan driving licence, or an International Driving Permit with an AA Ceylon recognition permit, plus NIC or passport.");
  out(`- Live listings right now: ${inv.total}. Data on this page refreshes hourly.`);
  out(`- Support: ${settingsData.supportMail}`);
  out();
  out("How to link: every category has a page at https://renta.lk/<category> and a page per district at https://renta.lk/<category>/<district>, e.g. " + absoluteUrl("/car-rent/kandy") + " or " + absoluteUrl("/tent-rent/badulla") + ". Search: " + absoluteUrl("/search?q=bbq+machine+colombo") + ".");
  out();

  for (const s of SECTIONS) {
    const types = categoriesInSection(s.slug, approved);
    out(`## ${s.name}`);
    out();
    out(`${s.tagline} Section page: ${absoluteUrl(`/${s.slug}`)}`);
    out();
    for (const c of types) {
      const n = countFor(inv, c);
      const from = minRateFor(inv, c);
      const live = n > 0 ? ` — ${n} listed${from ? `, from ${formatRs(from)}/day` : ""}` : "";
      out(`- [${md(c.noun)} for rent in Sri Lanka](${absoluteUrl(`/${c.slug}`)})${live}`);
      if (n > 0) {
        const where = DISTRICTS.filter((d) => countFor(inv, c, d) > 0).map(
          (d) => `[${d.name}](${absoluteUrl(cityPath(c, d))}) (${countFor(inv, c, d)})`,
        );
        if (where.length) out(`  - Available in: ${where.join(", ")}`);
      }
    }
    out();
  }

  out("## Owners");
  out();
  out(`- [Post a free ad](${absoluteUrl("/get-started")}): vehicles or any item. New item types can be suggested and go live after review.`);
  out();
  out("## Optional");
  out();
  out(`- [Full list of live ads with prices](${absoluteUrl("/llms-full.txt")})`);
  out(`- [Terms](${absoluteUrl("/terms")}) · [Privacy](${absoluteUrl("/privacy-policy")}) · [Refunds](${absoluteUrl("/refund-policy")})`);

  if (full) {
    const all: Listing[] = [];
    for (const find of [findListings, findItems]) {
      for (let offset = 0; offset < 3000; offset += 60) {
        const { items } = await find({ limit: 60, offset });
        all.push(...items);
        if (items.length < 60) break;
      }
    }
    out();
    out("## Live ads");
    out();
    for (const l of all) {
      const price = l.dailyRate ? `${formatRs(l.dailyRate)}/day` : l.eventRate ? `${formatRs(l.eventRate)}/event` : "price on request";
      const extra =
        l.kind === "vehicle"
          ? [l.seats ? `${l.seats} seats` : null, driverLabel(l.driverMode).toLowerCase(), l.fuel].filter(Boolean).join(", ")
          : [l.delivery ? "delivery available" : null, l.quantity && l.quantity > 1 ? `${l.quantity} available` : null].filter(Boolean).join(", ");
      out(`- [${md(l.title)}](${absoluteUrl(l.url)}) — ${md(l.category.noun)}, ${l.town ? `${md(l.town)}, ` : ""}${l.districtName}. ${price}${extra ? `. ${md(extra)}` : ""}.`);
    }
  }

  out();
  return lines.join("\n");
}
