# renta.lk hub — "rent anything" home + category sites

Date: 2026-12-03
Status: Approved in chat by the owner ("go ahead build"); written up for the record.
Builds on: `2026-10-17-renta-v2-design.md`.

## Intent

- Home (`/`) becomes a minimal hub: one headline, an AI search bar with
  minimal filters, and cards for every rental section. Mobile first.
- All SEO keywords and location links live at the bottom of the page.
- The whole current vehicle site keeps working; `/vehicles` is its home.
- New sections (camping, BBQ, sound, …) each get a minimal site where owners
  post ads easily and renters call/WhatsApp directly.
- Owners can suggest new item types; they go live only after admin approval.
- SEO is the first priority in every decision.
- **The first customers' vehicle ads (table `uploaded_rent_vehicles`) are
  never deleted, moved or rewritten.** They show under `/vehicles` and the
  vehicle portals.

## Decisions

| Topic | Decision |
|---|---|
| Vehicle URLs | `/vehicles` = vehicle home. Portals/city pages keep short URLs (`/car-rent`, `/car-rent/kandy`). |
| Sections | 10 open from day one: Vehicles, Camping & Hiking, BBQ & Party, Sound & Lighting, Event & Wedding, Cameras & Drones, Tools & Machinery, Electronics, Sports & Outdoor, Baby & Kids. Empty pages show "be the first to list" + noindex. |
| Item storage | New table `item_listings`. Vehicles stay in `uploaded_rent_vehicles`, untouched. |
| Item types | Seeded in code (`lib/catalog.ts`); owner-suggested ones in `item_types`, public only once approved. |
| AI search | Rule parser first (free, instant); Groq only when rules find nothing. Result is a canonical SEO URL where possible. |
| Renter contact for items | Call / WhatsApp (no enquiry form in this release). |

## URL scheme

| Level | Example |
|---|---|
| Hub | `/` |
| Section home | `/vehicles`, `/camping-gear`, `/bbq-party` |
| Item-type portal | `/car-rent`, `/tent-rent`, `/bbq-machine-rent` |
| Item × district | `/tent-rent/kandy` |
| Ad | `/tent-rent/kandy/4-person-tent-<uuid>` |

Aliases (`/tentrentella`, `/bbq-machine-hire-colombo`, `/campingequipment`)
301 to the canonical page. Old v1 URLs keep their existing redirects.

## Data

- `item_types` — slug, noun, plural, section, synonyms, status
  (`pending|approved|rejected|merged`), merged_into, suggested_by.
- `item_listings` — owner_id, section, type_slug, pending_type_id, title,
  description, district, town, price_daily, price_weekly, price_event,
  quantity, delivery, image_urls, status, reject_reason, bumped_until,
  featured_until, view_count, timestamps.
- `item_listings_public` view (active only, boost_rank).
- RLS: public reads active rows / approved types; owners read and write their
  own rows through their session; a trigger stops owners changing status
  (beyond active↔paused), boosts and ownership; admin writes via service role.

Vehicle pages read `listings_public`; until the v2 migration is run they fall
back to reading `uploaded_rent_vehicles` directly, so the 11 existing ads are
always shown.

## Owner-suggested item types

Post form → "Can't find it? Add a new item type" → type row `pending`, ad
`pending_review`. Admin → `/admin/items`: approve (edit name/slug/synonyms),
merge into an existing type, or reject. Approval moves waiting ads to the
type and makes them live; the new type gets portal + city pages, sitemap
entries and search synonyms automatically.

## SEO

Unique title/H1/description per page shaped like the query, JSON-LD
(Breadcrumb, ItemList, FAQPage, Product/Offer), live price lines, generated
intro + FAQ per type × district, sibling/nearby links, keyword link block at
the bottom of hub and section pages, sitemap of pages with ads, noindex on
empty pages, server-rendered pages with minimal client JS.

## Round 2 (2026-12-03, owner feedback)

- Mobile: solid bottom bar (Home · Near me · Post ad · Search · Account);
  header back button on every page but home (iOS has none); duplicate header
  icons hidden on phones.
- Near me (ported from v1): rounded (~1 km) location → nearest 60 ads across
  vehicles and items, ranked by the ad's pin or its district capital.
- First screen of every page: compact title + one meta line + search +
  chips; long intro copy moved below the listings; repeated prompts removed.
- Chip rows: snap respects padding, edges fade, wrap on desktop.
- Auth: one card with Sign in | Create account switch (keeps `?next`),
  Google first, show-password, WhatsApp field dropped from sign-up.
- Catalogue: 12 sections (added Clothing & Costumes, Musical Instruments),
  104 item types; migration seeds regenerated from `lib/catalog.ts`.
- AI assistants: robots.txt names AI crawlers; `/llms.txt` and
  `/llms-full.txt` describe the site with live counts, prices and ads.
- Sharing: generated 1200×630 JPEG previews (`/og/l/<id>` ad photo + title +
  price; `/og/c/...` branded cards) on every page.
- Loading: overlay popup for Near me and search; top progress bar + delayed
  pill for link taps. No route-level `loading.tsx` — it turns 308/404 into 200.
- Images: `NEXT_PUBLIC_IMAGE_CDN` switches section icons to CDN images;
  prompts in `docs/image-prompts.md`.
