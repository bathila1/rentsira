# renta.lk v2 — Design Spec

Date: 2026-10-17
Status: Draft for owner review
Scope: master design for the whole v2 programme. Each sub-project (§2) gets
its own implementation plan; sub-project 1 is planned first.

---

## 0. Intent

**What the owner asked for**

- renta.lk already pulls renters organically because of its domain. Grow it
  into a user-friendly, premium, Apple-like, mobile-first site.
- Domain supports renting *anything*, but the core is cars, vans and wedding
  cars — each with its own portal, all on renta.lk.
- SEO-first routes so the site ranks for searches like "car rent kurunegala".
- Existing vehicle listings ("ads") belong to the first customers and must be
  preserved. Site structure may change completely.
- Space for banner advertisements.
- Collect the renter details that rentals actually need.
- PayHere payment gateway, plus the Refund, Privacy and Terms pages its bank
  review requires.
- Advanced admin panel.
- Strong security on every side: rate limiting, DDoS, CSRF, XSS, no access to
  admin or other users' data, secure payments.

**Decisions made during brainstorming**

| Topic | Decision |
|---|---|
| What PayHere charges for | Owner/advertiser fees only. Renters pay owners offline. |
| Products | Bump, Featured/Top ad, Owner subscription, Banner ad slots |
| Renter handling | Enquiry only — no renter accounts, no ID document uploads |
| Categories at launch | Vehicles first; data model and URLs built for any category; item categories enabled from admin later |
| Hosting | Vercel, with Cloudflare in front (see risk R1) |
| Approach | Rebuild v2 in this repo, same Supabase project, migrate listings in place, 301 old URLs, all writes server-side |

**Assumptions (correct these if wrong)**

- A1. English only at launch. Sinhala/Tamil pages are a later project.
- A2. Owners keep publishing their phone/WhatsApp on listings, as today.
- A3. Listings stay free to post (with a cap per plan); money comes from the
  four paid products.
- A4. Existing owners are rewarded for being first: "Founding owner" badge and
  3 months of the Pro plan free. (Owner to confirm the offer.)

**Success criteria**

- Every existing active listing is live in v2 under the same owner, and every
  old URL 301s to its new home (no lost rankings, no 404s from old links).
- Category × city pages rank and convert: each has unique, useful content.
- An owner can buy each product with PayHere and it activates automatically
  only after a verified payment notification.
- Passes the security checklist in §11.9 before cutover.
- Mobile Lighthouse ≥ 90 on Performance, SEO, Accessibility for home, portal,
  city and listing pages.

---

## 1. Explicit non-goals for v2

- Online booking payments, escrow, payouts, damage deposits (renters pay
  owners directly).
- Renter accounts, renter ID verification, document uploads.
- Availability calendars / instant booking.
- Native mobile apps (the site is mobile-first and installable as a PWA later).
- AI search (the existing Groq/Gemini search is removed).
- Ikman.lk import.

---

## 2. Architecture and build order (approved)

**Stack:** Next.js 16 App Router + TypeScript, Tailwind 4, Supabase (Postgres,
Auth, Storage), Zod (validation), Upstash Redis (rate limiting), Cloudflare
(DNS/WAF/Turnstile), PayHere, an SMS gateway for OTP (§5.3).

**Code layout**

```
app/
  (public)/       home, portals, city pages, listing pages, search, legal, guides
  (owner)/        /dashboard — listings, enquiries, billing, profile
  admin/          admin panel (role-gated server-side)
  api/payhere/    notify webhook
lib/
  server/         the only code that writes to the DB ("server-only")
    auth.ts       getUser(), requireUser(), requireRole()
    ratelimit.ts
    validation/   one Zod schema per form / action
    repos/        listings, enquiries, orders, ads, users, audit
    payhere/      hash, verify, retrieve
  seo/            category & district registry, slug aliases, metadata, JSON-LD
  ui/             design-system components
supabase/migrations/   all schema, RLS and data migrations, in order
```

**Sub-projects (build order)**

1. **Foundation** — v2 schema, data migration, roles, security layer
   (auth guards, validation, rate limits, headers/CSP, Turnstile), design
   system shell, CI.
2. **Public site** — portals, SEO routes and redirects, listing pages, search,
   enquiry flow.
3. **Owner dashboard** — listing CRUD, image pipeline, enquiry inbox, profile
   and phone OTP.
4. **Payments and legal** — products, PayHere checkout + webhook, plans,
   invoices; rewritten Refund / Privacy / Terms.
5. **Admin panel.**
6. **Banner ad system.**

Cutover to production happens once after 1–5. 6 ships after launch.
Work happens on a `v2` branch with Vercel preview deployments against a
**staging Supabase project** cloned from production.

---

## 3. URL and SEO scheme

### 3.1 Principle

One canonical, readable URL per search intent. Spelling variants never get
their own pages (that is the doorway-page pattern Google penalises); they
301-redirect to the canonical page. Redirects capture typed URLs and old links;
**rankings come from the canonical page's content and listings.**

### 3.2 Canonical routes

| Route | Example | Purpose |
|---|---|---|
| `/` | | Home: search, category tiles, featured, cities |
| `/[category]` | `/car-rent`, `/van-rent`, `/wedding-car-rent` | Category portal |
| `/[category]/[district]` | `/car-rent/kurunegala` | Category × city page |
| `/[category]/[district]/[listing-slug]-[shortId]` | `/car-rent/kurunegala/toyota-premio-2018-k7x2p9` | Listing |
| `/vehicle-rent` and `/vehicle-rent/[district]` | | All vehicle types (replaces old `/rent/...`) |
| `/search` | `/search?q=premio&district=kandy` | Free search; `noindex, follow` |
| `/request` | | General "find me a vehicle" request (replaces `/book`) |
| `/guides/[slug]` | `/guides/rent-a-car-sri-lanka-cost` | Articles (content later) |
| `/advertise`, `/pricing` | | For owners/advertisers |
| `/refund-policy`, `/privacy-policy`, `/terms`, `/contact`, `/about` | | Legal and trust |
| `/dashboard/...` | | Owner area (`noindex`) |
| `/admin/...` | | Admin (`noindex`, blocked in robots) |

Launch vehicle categories (each a portal, configured in the `categories`
table, not hard-coded): `car-rent`, `van-rent`, `wedding-car-rent`,
`suv-rent`, `kdh-van-rent`, `bus-rent`, `bike-rent`, `tuk-tuk-rent`,
`lorry-rent`. Item categories (`bbq-machine-rent`, `jbl-speaker-rent`,
`fridge-rent`, …) exist in the table with `is_active = false`.

Listing URLs: the trailing `shortId` (6-char base32, unique) is authoritative.
If the rest of the path doesn't match the current category/district/title, the
page 301s to the canonical path. Titles and districts can change without
breaking links.

### 3.3 Alias redirects

Each category has a synonym list, e.g. car-rent: `car-rent`, `carrent`,
`car-for-rent`, `carforrent`, `rent-car`, `rentcar`, `rent-a-car`,
`rentacar`, `car-hire`, `carhire`.

A single middleware resolver handles one-segment paths that are not real
routes:

1. Lower-case, strip hyphens/underscores → `carrentkurunegala`.
2. Try to split into `{synonym}{district}` or `{district}{synonym}` using the
   known synonym and district lists (also tolerating district spelling
   variants like `nuwaraeliya`).
3. Match → 301 to `/car-rent/kurunegala`. No match → normal 404.

Also handled: `/car-rent-kurunegala` → `/car-rent/kurunegala`. Aliases are
generated from data, never stored as pages, and are not in the sitemap.

### 3.4 Old URL redirects (preserve existing rankings)

| Old | New |
|---|---|
| `/explore/[id]` | canonical listing URL (lookup via `legacy_vehicle_id`) |
| `/explore` (with filters) | `/search` with mapped params |
| `/rent/[district]` | `/vehicle-rent/[district]` |
| `/rent/[district]/[type]` | `/[type]-rent/[district]` |
| `/book` | `/request` |
| `/seller/...` | `/dashboard/...` |

### 3.5 Page content (ranking material)

Each portal and city page renders:

- Unique H1 and title shaped like the query ("Car for Rent in Kurunegala —
  Daily & Monthly Rates").
- Listing grid (featured first, then bumped, then newest).
- A live price summary computed from listings ("Cars in Kurunegala: from
  Rs. 6,500/day, average Rs. 9,200/day").
- An admin-editable intro and FAQ per category and per category × city.
- Links to nearby districts and sibling categories.
- JSON-LD: BreadcrumbList, ItemList, FAQPage. Listings: Product + Offer.

**Thin-content guard (kept from v1):** a category × city page is `index`
and in the sitemap only with ≥ 3 active listings. Below that it renders
(for users) with `noindex, follow`.

Wedding-car portal gets wedding-specific filters and copy (decorations,
hours, chauffeur, colour) and its own hero.

---

## 4. Data model v2

All tables have RLS enabled with **default deny**; policies are listed in §11.4.

```
categories      id, slug, name, kind('vehicle'|'item'), parent_id, is_active,
                sort, synonyms text[], attribute_schema jsonb, seo_intro, seo_faq jsonb
districts       id, slug, name, province, aliases text[], lat, lng   (25 rows, seeded)
seo_content     category_id, district_id, intro, faq jsonb       (per category × city overrides)

profiles        id (= auth.users.id), display_name, business_name, phone,
                phone_verified_at, whatsapp, district_id, avatar_path,
                is_founding_owner, status('active'|'suspended'|'banned'), created_at
user_roles      user_id, role('super_admin'|'admin'|'moderator'|'finance'),
                granted_by, granted_at   — never writable by normal users

listings        id uuid, short_id, owner_id, category_id, district_id, town,
                title, slug, description (plain text), lat, lng,
                price_daily, price_weekly, price_monthly, price_note,
                attributes jsonb, status('draft'|'pending_review'|'active'|
                'paused'|'rejected'|'expired'), reject_reason,
                bumped_at, featured_until, published_at, expires_at,
                created_at, updated_at, deleted_at, legacy_vehicle_id,
                search tsvector (generated)
listing_images  id, listing_id, storage_path, position, width, height, blurhash

enquiries       id, ref_code, listing_id (nullable for /request), owner_id (nullable),
                category_id, district_id, payload jsonb (validated fields, §5),
                renter_name, renter_phone, phone_verified, status('new'|
                'seen'|'contacted'|'closed'|'spam'), ip_hash, created_at
contact_clicks  listing_id, kind('call'|'whatsapp'), day, count   (aggregated, no PII)

plans           id, code('free'|'pro'|'business'), name, listing_limit,
                monthly_bumps, badge, price_1m, price_3m, price_12m, is_active
products        id, code, kind('bump'|'featured'|'plan'|'banner'),
                name, duration_days, price, config jsonb, is_active
subscriptions   id, owner_id, plan_id, starts_at, ends_at, source_order_id
orders          id, order_no, user_id, product_id, target_id (listing/campaign),
                amount, currency, status('pending'|'paid'|'failed'|'cancelled'|
                'refunded'|'chargeback'), created_at, paid_at, fulfilled_at
payments        id, order_id, payhere_payment_id UNIQUE, status_code, amount,
                currency, method, card_mask, raw jsonb, verified_at
payhere_events  id, received_at, body jsonb, signature_ok, processed, error
invoices        id, invoice_no, order_id, issued_at, snapshot jsonb

ad_slots        id, code, page, size, is_active
ad_campaigns    id, advertiser_id, slot_id, starts_at, ends_at, status, order_id
ad_creatives    id, campaign_id, image_path, link_url, alt, status('pending'|'approved'|'rejected')
ad_stats        creative_id, day, impressions, clicks

site_settings   (exists; admin check moves from email to user_roles)
audit_log       id, actor_id, action, entity, entity_id, before jsonb, after jsonb,
                ip_hash, created_at   — insert-only
```

Vehicle attributes (`attributes` jsonb, validated by a Zod schema per
category): make, model, year, transmission, fuel, seats, with_driver
(`self_drive`|`with_driver`|`both`), ac, mileage_limit_km_per_day,
extra_km_rate, deposit_note. Wedding cars add: colour, decoration_available,
hourly_package_note. Frequently filtered keys get expression indexes.

### 4.1 Migration from v1 (sub-project 1)

1. Seed `categories` and `districts`.
2. `uploaded_rent_vehicles` → `listings`: map `type` → category, `district` →
   district_id, structured fields → `attributes`, keep `seller_id` as
   `owner_id`, set `legacy_vehicle_id`, generate `short_id` and slug, status
   `active`. Map bump state → `bumped_at`.
3. `image_urls[]` → `listing_images` (existing storage objects reused, not
   copied).
4. `booking_requests` → `enquiries` (status preserved, payload from columns).
5. `profiles`: add new columns; set `is_founding_owner = true` for every owner
   with ≥ 1 listing; grant 3-month Pro subscriptions (pending A4).
6. Admin email → `user_roles` row `super_admin`.
7. Old tables renamed `legacy_*`, made read-only, dropped after 90 days.
8. Verification query: row counts and per-owner listing counts match before
   and after. Run on staging first, then production in the cutover window.

---

## 5. Renter enquiry flow

Renters never create accounts. They contact the owner through the listing's
**Call / WhatsApp** buttons (as today), or send a structured **enquiry**.
The enquiry gives the owner what they need to qualify the renter.

### 5.1 Fields

Researched against Sri Lankan rental practice. Foreign self-drivers need an
International Driving Permit plus an AA Ceylon recognition permit, or a Sri
Lankan licence. Owners verify documents and take deposits at pickup.

**Step 1 — Trip** (single screen on mobile)
- Pickup date + time; return date + time
- Pickup location: district + town; "different drop-off" toggle → drop-off location
- Self-drive or with driver
- Passengers (and luggage, for vans)
- Purpose: Personal · Wedding · Airport transfer · Tour · Business · Event · Other
- *Wedding only:* event date, hours needed, decoration needed (Y/N), colour preference
- *Item categories (later):* delivery needed, duration

**Step 2 — You**
- Full name
- Mobile number → OTP verification
- WhatsApp: same number / different number
- Email (optional)
- Residency: Sri Lankan resident / Foreign national
- *If self-drive:* licence held — Sri Lankan licence / IDP + AA Ceylon permit /
  Foreign licence only (shows a notice that a recognition permit is required
  before driving)
- Notes (optional, 500 chars, plain text)
- Confirmations (required checkboxes):
  - "I will show my NIC/passport and driving licence to the owner at pickup and
    pay any deposit directly to the owner."
  - "I agree to the Terms and Privacy Policy, and to renta.lk sharing these
    details with this owner." (PDPA consent)

**Deliberately not collected:** NIC/passport numbers, licence numbers,
document images, addresses. The owner sees those at pickup. This keeps
renta.lk's personal-data liability low (Personal Data Protection Act No. 9
of 2022).

### 5.2 Delivery

- Saved to `enquiries`; owner sees it in `/dashboard/enquiries` and gets an
  SMS/WhatsApp-link notification. Renter sees a confirmation with `ref_code`
  and the owner's contact buttons.
- `/request` (no listing): goes to the admin queue, which forwards to matching owners.
- Retention: enquiries anonymised (name/phone removed) after 12 months.

### 5.3 OTP

- SMS via a Sri Lankan gateway (e.g. Notify.lk / Text.lk — owner to pick and
  open an account). Codes: 6 digits, hashed at rest, 5-minute expiry, 5
  attempts max.
- Heavily rate-limited (§11.5) and behind Turnstile, because SMS endpoints are
  a target for SMS-pumping fraud that costs money per message.

---

## 6. Owner side

- Sign up / log in: email + password, or Google. Phone OTP verification
  required before the first listing goes live.
- `/dashboard`: listings (status, views, call/WhatsApp clicks, enquiries),
  enquiry inbox, billing (plan, orders, invoices), profile.
- Listing form: pick category → category-specific fields → photos (up to 10,
  drag to reorder) → price → publish. New owners' first listing goes to
  `pending_review`; trusted owners publish directly (admin-configurable).
- Listings expire after 60 days unless renewed (one tap); expiry keeps the
  site fresh and stale ads out of the index.
- Plan limits enforced server-side (Free: 2 active listings; Pro/Business per
  `plans` table).

---

## 7. Payments (PayHere)

### 7.1 Products

All prices live in the `products` / `plans` tables and are edited in admin.

| Product | What it does |
|---|---|
| Bump | Sets `bumped_at = now()`; listing sorts above unbumped ones. 1 bump, or packs. |
| Featured | Pinned in "Featured" row of its category × city page and portal for 7/14/30 days. Max 3 per page (scarcity keeps it valuable; admin-configurable). |
| Plan | Free / Pro / Business: listing limit, monthly free bumps, badge. Prepaid 1, 3 or 12 months. |
| Banner | Ad slot × duration (§10). |

Plans are **prepaid, not auto-renewing** at launch: no stored cards, simpler
PayHere approval, and the refund policy stays simple. Renewal reminders go
out by SMS/email 7 days and 1 day before expiry. Recurring billing can come later.

### 7.2 Payment flow

1. Owner clicks **Buy** → server action (session + role + ownership of the
   target listing checked) creates an `orders` row with the **amount read from
   the DB**. The client never sends a price.
2. Server computes the PayHere `hash`
   (`UPPER(MD5(merchant_id + order_id + amount(2dp) + currency + UPPER(MD5(merchant_secret))))`)
   and returns the checkout parameters. The merchant secret exists only in a
   server env var.
3. Browser is redirected to PayHere's hosted checkout. **Card data never touches
   renta.lk.**
4. PayHere calls `POST /api/payhere/notify`. The handler:
   - stores the raw body in `payhere_events`;
   - recomputes and checks `md5sig`
     (`UPPER(MD5(merchant_id + order_id + payhere_amount + payhere_currency +
     status_code + UPPER(MD5(merchant_secret))))`);
   - checks `merchant_id`, order exists and is `pending`, and amount + currency
     match the order **exactly**;
   - cross-checks the payment with PayHere's Merchant API (payment retrieval)
     before fulfilling;
   - is idempotent: `payhere_payment_id` UNIQUE, fulfilment in one DB
     transaction, repeat notifications are no-ops;
   - `status_code = 2` → mark paid, fulfil (bump / feature / subscription /
     campaign), issue invoice, write audit log. `-1/-2/-3` → failed / cancelled
     / chargeback (chargeback reverses fulfilment).
5. `return_url` only **shows** status by reading the order. It never fulfils.
6. A reconciliation job (daily) lists orders stuck in `pending` > 1 hour and
   re-checks them via the Merchant API.

Exact field formats are verified against PayHere's current Checkout API docs
during sub-project 4, with sandbox tests for every status code.

Sandbox/live mode comes from `site_settings` (exists). Live credentials are
used only when payments are enabled **and** the env has live keys.

---

## 8. Legal pages

PayHere's partner banks require Refund, Privacy and Terms, clearly linked
(footer on every page, and on checkout). They are rewritten for v2 in
sub-project 4 to describe what renta.lk actually sells.

- `/terms` — the business (legal name, registration no., address, contact),
  marketplace role (renta.lk is a listing platform, not a party to rentals),
  owner obligations and prohibited listings, renter responsibilities, paid
  products and pricing, account suspension, IP, liability limits, governing
  law (Sri Lanka), changes.
- `/refund-policy` — digital services: full refund if the product could not be
  activated or for duplicate charges; requests within 7 days; once a
  bump/feature/plan/banner has run, no refund for the used period; refunds go
  to the original card via PayHere within 5–10 business days; contact details.
  Rental disputes are between renter and owner.
- `/privacy-policy` — what is collected (owner accounts, enquiry fields, click
  stats, cookies/analytics), purpose, sharing (enquiry → that owner; PayHere for
  payments; SMS provider), retention (§5.2), security, PDPA rights (access,
  correction, deletion) and how to exercise them, contact.

Owner must supply: legal business name, registration number (if any),
physical address, support email and phone.

---

## 9. Admin panel

### 9.1 Access

- Roles in `user_roles`: `super_admin` (everything, manages roles),
  `admin` (everything except roles and settings), `moderator` (listings,
  enquiries, ad creatives), `finance` (orders, refunds, invoices).
- **Every admin server action and data fetch checks the role itself.** The
  layout check is for UX only (Next.js layouts are not a security boundary).
- **MFA required** (Supabase TOTP; admin actions require session level `aal2`).
- **Cloudflare Access** (Zero Trust, free tier) in front of `/admin/*`, so the
  admin area is unreachable without passing Cloudflare identity first.
- Admin sessions expire after 8 hours idle.

### 9.2 Modules

| Module | Capabilities |
|---|---|
| Dashboard | Listings by status, enquiries/day, revenue, top categories × cities, top search terms, contact clicks |
| Listings | Review queue (approve / reject with reason), edit, pause, feature/bump manually, create on behalf of an owner |
| Owners | Search, view listings & orders, verify phone manually, suspend/ban, grant plan, founding-owner flag |
| Enquiries | View, mark spam, forward `/request` enquiries to owners |
| Orders & payments | List/filter, view PayHere events, reconcile, mark refunded (after refunding in PayHere portal), invoices |
| Products & plans | Prices, durations, limits, activate/deactivate |
| Categories & SEO | Enable categories, synonyms, intros and FAQs per category and per category × city |
| Banner ads | Slots, campaigns, creative approval, schedule, stats |
| Settings | Payments on/off, sandbox/live, auto-publish rules, maintenance mode |
| Security | Audit log, rate-limit hits, failed logins, blocked identifiers |

Every mutation writes to `audit_log` with before/after values. There is no
"log in as user" feature.

---

## 10. Banner ad system (sub-project 6)

- Slots: `home_below_hero`, `portal_top`, `city_inline` (every 8th card),
  `listing_bottom`. Fixed aspect ratios, reserved space (no layout shift).
- Advertiser buys slot × weeks → uploads creative (image + link + alt) →
  admin approves → runs on schedule.
- Rendered as "Sponsored", link `rel="sponsored noopener"`; images served from
  our storage (no third-party scripts, so no CSP holes).
- Impressions/clicks counted server-side, aggregated per day, bot user-agents
  and Cloudflare-flagged bots excluded.
- Empty slot → house ad ("Advertise here") showing that slot's current
  lowest weekly price from `products`.

---

## 11. Security

Goal: defence in depth, so a single bug does not expose data or money.
No system is unhackable. This design removes the common attack paths and
limits the damage of any one failure.

### 11.1 Edge (Cloudflare + Vercel)

- Cloudflare proxied DNS, SSL Full (strict), HSTS (preload after launch).
- WAF managed rules, Bot Fight Mode, custom rate-limit rules on `/api/*`,
  auth pages, enquiry and OTP routes; "Under Attack" mode available in an
  incident.
- Turnstile (free CAPTCHA) on register, login, password reset, enquiry, OTP
  send, contact.
- Vercel Firewall rules as a second layer.

### 11.2 Authentication and sessions

- Supabase Auth with SSR cookies (HttpOnly, Secure, SameSite=Lax).
- Server always uses `auth.getUser()` (validated with Supabase), never trusts
  `getSession()` alone.
- Leaked-password protection and minimum length 10 enabled in Supabase.
- Email verification required. MFA optional for owners, mandatory for admins.
- Login attempts limited per IP and per email; generic error messages (no
  account enumeration).

### 11.3 Authorisation — no peeking at other users' data

- The browser never writes to tables directly; anon/authenticated roles get
  **no insert/update/delete** policies on business tables. All writes go
  through server actions in `lib/server`, which: validate input with Zod →
  `requireUser()`/`requireRole()` → check ownership
  (`listing.owner_id = user.id`) → write.
- Server-side reads for the owner dashboard always filter by the session user,
  and RLS enforces the same rule underneath (second wall).
- Service-role key used only in `lib/server/admin/*` and the PayHere webhook,
  imported via `server-only` modules. It never appears in `NEXT_PUBLIC_*`.
- IDs are UUIDs; public listing IDs are random short IDs. Nothing is sequential.

### 11.4 Row-level security policies

| Table | anon | authenticated | notes |
|---|---|---|---|
| categories, districts, seo_content, plans, products, ad_slots | select active | select active | |
| listings, listing_images | select where `status='active'` and not deleted | same + own rows (any status) | writes server-only |
| profiles | via `public_profiles` view: display_name, business_name, phone, whatsapp of owners with active listings | own row | role/status/founding columns not updatable |
| enquiries | none | select own (owner_id = uid) | inserts server-only |
| orders, payments, invoices, subscriptions | none | select own | writes service-role only |
| user_roles, audit_log, payhere_events, ad_stats | none | none | service-role only |

RLS is tested automatically (§12) with anon, owner A, owner B and admin
clients. Owner B must never read owner A's enquiries or orders.

### 11.5 Rate limits (Upstash, sliding window)

| Action | Limit |
|---|---|
| Login | 5 / 15 min per IP+email; 30 / hour per IP |
| Register / password reset | 5 / hour per IP |
| OTP send | 3 / hour per phone, 10 / day per IP, Sri Lankan numbers only |
| OTP verify | 5 attempts per code |
| Enquiry submit | 5 / hour per IP, 3 / day per phone per listing |
| Listing create/update | 30 / hour per user |
| Image upload | 60 / hour per user |
| Search | 60 / min per IP |
| PayHere notify | 120 / min (signature still required) |

Over-limit responses: HTTP 429, logged to the security view.

### 11.6 Request forgery and injection

- **CSRF:** Server Actions are protected by Next.js's Origin check plus
  SameSite cookies; every mutating route handler checks `Origin` against
  renta.lk explicitly. The PayHere webhook has no session and is authenticated
  by signature + Merchant API cross-check.
- **XSS:** React escaping everywhere; user text stored and rendered as plain
  text (no HTML/markdown from users). JSON-LD serialised with `<` escaped.
  Strict CSP with per-request nonces.
- **SQL injection:** only parameterised queries via the Supabase client / RPC;
  `ilike` input escaped (existing `escapeLike`); no string-built SQL.
- **Open redirects:** `next=` parameters accept only same-site relative paths.

### 11.7 Headers

`Content-Security-Policy` (nonce-based; allowlist PayHere, Turnstile, Google
Analytics, Supabase storage), `Strict-Transport-Security`,
`X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`,
`Permissions-Policy` (camera/mic off; geolocation self), `frame-ancestors 'none'`.

### 11.8 Uploads

- Owners get short-lived **signed upload URLs** from the server, scoped to
  `listings/{owner_id}/{listing_id}/`.
- Server then validates magic bytes, size ≤ 8 MB and dimensions, **re-encodes
  with sharp to WebP and strips EXIF** (removes GPS location from phone
  photos), and only then attaches the image to the listing.
- Storage bucket: public read, no client write policies.

### 11.9 Operations

- Secrets only in Vercel env vars. Rotate the Supabase keys and the Google
  OAuth secret at cutover. Delete the stray `client_secret_*.json` from disk.
- Dependabot + `npm audit` in CI; lockfile committed.
- Supabase daily backups (enable PITR if budget allows); a restore is tested
  once before cutover.
- Alerts: webhook signature failures, spikes in 429s, failed admin logins.
- **Pre-cutover checklist:** OWASP ASVS Level 2 items relevant to the stack,
  RLS test suite green, header scan (securityheaders.com A+), dependency audit
  clean, PayHere sandbox test of every status code. An external penetration test
  is recommended before taking live payments.

### 11.10 Risks

- **R1 — Cloudflare proxy in front of Vercel.** Vercel discourages putting a
  reverse proxy in front of it: it can interfere with Vercel's caching,
  firewall and IP visibility. Sub-project 1 tests it on staging. Fallback:
  Cloudflare for DNS, Turnstile and Access only, with Vercel Firewall (WAF
  rules, rate limiting, Attack Challenge Mode) doing the edge protection.
- **R2 — SMS cost abuse.** Mitigated by §5.3 / §11.5; also a daily SMS budget
  cap that disables OTP sending and alerts admin.
- **R3 — Migration data loss.** Mitigated by staging rehearsal, row-count
  verification, and keeping `legacy_*` tables for 90 days.

---

## 12. UI and design system

- **Feel:** Apple-like. System font stack (`-apple-system, "SF Pro", Inter`),
  generous whitespace, large confident type, 16–24 px radii, soft shadows,
  frosted-glass header (`backdrop-blur`), restrained palette with one accent
  colour, light and dark mode.
- **Mobile-first:** bottom tab bar (Home · Search · Post · Dashboard), bottom
  sheet for filters, swipeable photo gallery, sticky Call/WhatsApp bar on
  listings, 44 px minimum tap targets.
- **Components (lib/ui):** Button, Input, Select, Sheet, Card, ListingCard,
  Gallery, Chip, Badge, Tabs, Toast, Skeleton, EmptyState, AdSlot.
- **Performance:** server components by default, `next/image` with AVIF/WebP,
  images sized per breakpoint, no client JS on SEO pages beyond what's needed.
  Budget: LCP < 2.5 s on 4G, CLS < 0.05.
- Accessibility: WCAG 2.1 AA contrast, focus states, labels on every input.

---

## 13. Testing

- **Unit (Vitest):** Zod schemas, slug/alias resolver, price/plan rules,
  PayHere hash + signature verification (against known vectors), rate-limit
  keys.
- **RLS tests:** scripted against staging Supabase with anon / owner A /
  owner B / admin clients, asserting every row in §11.4.
- **Integration:** PayHere webhook handler with sandbox payloads for each
  status code, replays (idempotency), tampered amount, bad signature.
- **E2E (Playwright, mobile viewport):** browse portal → city → listing →
  enquiry; owner sign-up → OTP → create listing → buy bump (sandbox); admin
  approve listing.
- **Migration test:** run on a production clone, assert counts and spot-check
  listings and redirects.
- CI on every PR: typecheck, lint, unit, build.

---

## 14. Owner inputs needed (not blocking sub-project 1)

1. Business legal name, registration number, address, support email/phone (legal pages, PayHere).
2. Prices for bump, featured, plans and banner slots.
3. SMS gateway choice and account (Notify.lk, Text.lk, or other).
4. Confirm the founding-owner offer (A4).
5. Confirm the launch vehicle category list (§3.2).
6. PayHere merchant account (sandbox now, live after bank approval).
