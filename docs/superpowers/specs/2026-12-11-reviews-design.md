# Ratings & reviews — design

Date: 2026-12-11 · Status: awaiting owner review

## Goal
Customers rate a vehicle or item after renting it (1–5 stars, optional comment) so other
customers can trust good owners. Must be very easy on a phone, strongly protected against bots
and fake reviews, placed low on the ad page (not a headline feature), cheap to run on the free
plans, and must not disturb anything already live.

## Decisions (agreed with the owner)
| Topic | Decision |
|---|---|
| Who can review | Anyone signed in with an **SMS-verified mobile number**. Not signed in → the existing phone → code → name flow runs inside the review sheet and creates the account automatically. |
| Bot protection | Cloudflare Turnstile on the SMS step (existing) **and** on posting; rate limits. |
| Content | **1–5 stars required**, comment **optional**, max 500 characters. |
| Publishing | **Shows immediately.** Anyone can Report; admin hides/shows/deletes. **No auto-hide** on reports. |
| Owner reply | **One public reply per review** (editable), max 300 characters. |
| Where shown | Ad page only, below the Location section; star rating also given to **Google** (structured data). **Not on cards.** |
| Owner alerts | v1: "new reviews" count in the dashboard (owners have no push notifications yet). |

## Data (one additive migration, nothing existing changes)
`supabase/migrations/20261215_reviews.sql`, idempotent, run in the Supabase SQL editor.

**`public.reviews`**
- `id uuid pk default gen_random_uuid()`
- `listing_kind text check in ('vehicle','item')`, `listing_id uuid not null`
  (no FK because it points at one of two tables; the server validates the ad exists and is
  public. Reviews of a removed ad simply stop showing (the ad page is gone) and the owner
  dashboard labels them "Removed ad")
- `owner_id uuid` — the ad's owner, **always set on the server** from the ad, never from the form
- `reviewer_id uuid not null references auth.users on delete cascade`
- `reviewer_name text not null` (shown as first name + initial, e.g. "Nimal P.")
- `rating smallint not null check (rating between 1 and 5)`
- `comment text check (char_length(comment) <= 500)`
- `status text not null default 'visible' check in ('visible','hidden')`
- `owner_reply text check (char_length(owner_reply) <= 300)`, `owner_reply_at timestamptz`
- `report_count integer not null default 0`
- `owner_seen boolean not null default false` (drives the dashboard "new" count)
- `created_at`, `updated_at timestamptz default now()`
- `unique (listing_kind, listing_id, reviewer_id)` — one review per person per ad; posting again edits it
- indexes: `(listing_kind, listing_id, created_at desc)`, `(owner_id, created_at desc)`, `(status, report_count desc)`

**`public.review_reports`**: `review_id uuid references reviews on delete cascade`,
`reporter_key text` (user id, or hashed IP if signed out), `reason text <= 200`, `created_at`;
`unique (review_id, reporter_key)`.

**Security**: RLS on, `revoke all from anon, authenticated` on both tables (same model as
`push_subscriptions`). Every read and write goes through server code with the service role.
The public never sees phone numbers, reviewer ids or reports.

## Protection
- Must be signed in; the account's phone must be verified (`profiles.phone_verified`); blocked/suspended accounts can't post.
- Turnstile token required on post; rate limits: 5 posts/day per account, 10/hour per IP (Upstash, existing helper).
- Owner can't review their own ad (`owner_id = reviewer_id`, also same verified phone).
- Comment filter rejects: links/URLs, phone numbers (stops spam & contact-poaching), and a
  bad-word list (English + common Singlish), with a friendly message. Text is stripped of tags/control chars.
- Reports: one per person per review, rate-limited; increments `report_count`; admin gets a push.

## Reading & cost
- New cached snapshot `getReviewSnapshot()` in `lib/reviews.ts`: all **visible** reviews
  (public columns only), tagged `public-data`, same pattern and `SNAPSHOT_CAP` fallback as
  vehicles/items → **one extra cached read** for the whole site (7 instead of 6).
- Per-ad average and count computed in memory. Over the cap → per-ad cached query fallback.
- New/edited review, reply or admin hide calls `refreshPublicData()` (background refresh);
  the writer sees their own review immediately from the action's response.
- Ad page JSON-LD gets `aggregateRating` + up to 5 `review` entries when the ad has ≥1 review.

## UI
**Ad page** (`app/(site)/[category]/[district]/[listing]/page.tsx`), new `Reviews` section
after the details/contact grid and before "More … in <district>" (on phones: below the owner
contact card), so it never competes with the ad itself:
- No reviews: one slim line "No reviews yet" + **Rate this** button.
- Has reviews: "★ 4.6 · 12 reviews", latest 3 reviews, **Show all** expands the rest.
- Signed in with an email/Google account whose phone isn't verified → "Verify your mobile
  number to post a review" linking to `/dashboard/profile` (existing verify flow).
- Review row: stars, "Nimal P.", relative date, comment, owner reply indented ("Reply from owner"), tiny "Report" link.
- **Rate this** → bottom sheet (phone) / dialog (desktop): five large tap-target stars,
  optional "Tell others how it went" box with a character counter, **Post**. Not signed in →
  the same sheet shows phone → code → name (reuses the existing phone sign-in form,
  refactored to accept an `onSignedIn` callback), then returns to the stars without a reload.
- Wedding ads use the gold theme automatically (tokens).

**Owner dashboard**: `/dashboard/reviews` — reviews on the owner's ads, newest first, "New"
badges; Reply / Edit reply; Report. The dashboard Overview gets a "Reviews" card with the
unseen count (the 5-tab nav stays as it is; a 6th tab would crowd phones).

**Admin**: `/admin/reviews` — all reviews, filter "Reported first", Hide / Show / Delete, audit-logged.

## Legal (same change)
- **Terms**: new "Ratings and reviews" section — honest, your own experience, no abuse,
  false statements, personal data or links; renta.lk may hide or remove reviews and acts on
  complaints (Online Safety Act No. 9 of 2024); reviewer grants renta.lk a licence to display;
  renta.lk does not verify that a rental happened and is not responsible for review content;
  owners may reply once.
- **Privacy**: what is stored (rating, comment, name shown as first name + initial, account id,
  reports), phone never shown, kept until the reviewer deletes it or their account is deleted.
- Bump `LEGAL_UPDATED`.

## Not in v1
Stars on cards; photos in reviews; owner push notifications; "verified rental" badge
(would need bookings through the site).

## Testing
- Type-check, lint, `next build`.
- Local: post (new phone account and existing account), edit, owner can't review own ad,
  bad-word/link/phone rejection, rate limit, report, owner reply, admin hide → disappears after refresh.
- Phone + desktop screenshots of the ad page section, sheet, dashboard and admin pages.
- Live (after "push"): crawl all sitemap URLs (expect 200), check Admin → Errors.
- Migration is additive; until it is run, the section hides itself (code checks for the table and degrades to nothing).
