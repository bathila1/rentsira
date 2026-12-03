# renta.lk — image prompts for ChatGPT

One image per home-page card (12 total). Paste the **style block** first, then
one **subject line** per request. Generate them in the same chat so the style
stays consistent.

## How they're used

1. Save ChatGPT's PNGs in `public/images_generated/` named by section slug
   (e.g. `camping-gear.png`).
2. Convert them to small WebP files in `public/sections/<slug>.webp`
   (768 x 768, quality 80 — about 20-70 KB each). Any converter works, e.g.
   squoosh.app; the current set was made with `sharp`.
3. That's it: `/public` is served from Vercel's global CDN and resized per
   device by `next/image`. Home cards and section share images pick them up
   automatically (`lib/images.ts`).

Optional — serve from jsDelivr instead (the repo is public): set
`NEXT_PUBLIC_IMAGE_CDN=https://cdn.jsdelivr.net/gh/bathila1/rentsira@master/public`
after the files are pushed to that branch.

## Style block (paste first, every time)

```
Create a square 1:1 product photograph for a premium rental marketplace app
icon tile. Style: minimal Apple-store product photography. One hero object,
centered, filling about 65% of the frame, three-quarter view from slightly
above. Soft diffused studio light from the upper left, one gentle soft shadow
under the object. Seamless plain background in a muted, desaturated tone of
{COLOR}, smooth subtle gradient, no texture, no props, no scenery. Crisp
focus, realistic materials, high-end, calm and simple. Absolutely no text,
no letters, no numbers, no logos, no brand names, no watermarks, no people,
no hands. Must read clearly when shown very small (64 px).
```

## Subjects (replace {COLOR} with the colour given)

| File | {COLOR} | Subject line |
|---|---|---|
| `vehicles.webp` | soft red | A clean modern white compact hatchback car, generic design with no badges, front three-quarter view. |
| `camping-gear.webp` | sage green | A small dome camping tent in olive and tan with a rolled sleeping bag beside it. |
| `bbq-party.webp` | warm orange | A compact black charcoal BBQ grill with a lid, gentle glow of embers, no food. |
| `sound-lighting.webp` | soft violet | A portable black party speaker on its side angle, subtle RGB light ring, no logo. |
| `event-items.webp` | soft magenta | A white folding event chair with a satin chair sash and a small floral arrangement at its base. |
| `cameras-drones.webp` | soft blue | A black mirrorless camera with a lens, beside a small folded white drone. |
| `tools-machinery.webp` | warm amber | A compact yellow portable petrol generator with a black frame. |
| `electronics.webp` | soft teal | A small white home cinema projector with its lens facing the viewer. |
| `sports-outdoor.webp` | sky blue | A teal and white surfboard leaning beside a matte mountain bicycle wheel (partial bike). |
| `baby-kids.webp` | soft pink | A modern light grey baby stroller with a sunshade, side three-quarter view. |
| `clothing-costumes.webp` | dusty rose | A folded rich red and gold Kandyan-style silk saree with a small gold necklace on top. |
| `musical-instruments.webp` | soft indigo | A natural wood acoustic guitar standing upright beside a small traditional Sri Lankan drum. |

## If a result isn't right

- Too busy → add: "Remove everything except the main object."
- Logo or text appeared → add: "Remove all text and logos; plain unbranded surfaces."
- Looks cheap → add: "More premium: cleaner light, softer shadow, matte materials."
- Inconsistent set → add: "Match the lighting, angle and background softness of the previous images exactly."

## Share images

Not needed: renta.lk generates its own WhatsApp/Facebook preview images
(`/og/...`): the ad's photo with title and price, or a branded card. Once
the section images exist, the section share cards include them too.
