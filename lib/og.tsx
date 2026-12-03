import "server-only";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { absoluteUrl } from "@/utils/seo";
import { isOwnStorageUrl } from "@/lib/storage-url";

/**
 * Social share images (WhatsApp, Facebook, X, LinkedIn, Telegram, Viber).
 *
 * Always 1200×630 JPEG, ~100 KB: WhatsApp silently drops previews whose image
 * is large, WebP, or slow, so everything is rendered here and re-encoded.
 */
export const OG_SIZE = { width: 1200, height: 630 };

const RED = "#e11d48";

/**
 * Geist Bold (the site's typeface) for headlines. The renderer only bundles the
 * regular weight, so the bold TTF is fetched once from Google Fonts and kept in
 * memory. Plain UA → Google serves TrueType, which the renderer needs.
 * On any failure the images still render, in the regular weight.
 */
let boldFont: Promise<ArrayBuffer | null> | null = null;
function loadBold() {
  boldFont ??= (async () => {
    try {
      const css = await (await fetch("https://fonts.googleapis.com/css2?family=Geist:wght@700", { signal: AbortSignal.timeout(4000) })).text();
      const url = css.match(/src: url\((.+?)\) format\('(?:truetype|opentype)'\)/)?.[1];
      if (!url) return null;
      const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
      return res.ok ? await res.arrayBuffer() : null;
    } catch {
      return null;
    }
  })().then((f) => {
    if (!f) boldFont = null; // try again next time
    return f;
  });
  return boldFont;
}

async function options() {
  const bold = await loadBold();
  return { ...OG_SIZE, fonts: bold ? [{ name: "Geist", data: bold, weight: 700 as const, style: "normal" as const }] : undefined };
}

/** Only our own images: this project's storage, /public files, or our jsDelivr mirror. */
const OWN_MIRROR = "https://cdn.jsdelivr.net/gh/bathila1/";

/**
 * Photos are WebP (storage, /public/sections); the renderer needs JPEG/PNG,
 * so fetch, crop and re-encode. Site-relative paths are fetched from our own
 * origin (public files aren't on the serverless filesystem).
 */
export async function photoDataUri(
  src: string | null | undefined,
  size: { width: number; height: number } = { width: 1200, height: 630 },
): Promise<string | null> {
  if (!src) return null;
  const url = src.startsWith("/") ? absoluteUrl(src) : src;
  if (!src.startsWith("/") && !url.startsWith(OWN_MIRROR) && !isOwnStorageUrl(url)) return null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (!res.ok) return null;
    const buf = await sharp(Buffer.from(await res.arrayBuffer()))
      .rotate()
      .resize(size.width, size.height, { fit: "cover", position: "attention" })
      .jpeg({ quality: 82 })
      .toBuffer();
    return `data:image/jpeg;base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
}

async function toJpeg(img: ImageResponse): Promise<Response> {
  const png = Buffer.from(await img.arrayBuffer());
  const jpg = await sharp(png).jpeg({ quality: 78, mozjpeg: true }).toBuffer();
  return new Response(new Uint8Array(jpg), {
    headers: {
      "Content-Type": "image/jpeg",
      // Shares are re-fetched by every app; let the CDN serve them.
      "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
    },
  });
}

function Logo({ size = 40, pill = false }: { size?: number; pill?: boolean }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "baseline",
        fontSize: size,
        fontWeight: 700,
        letterSpacing: -1.5,
        color: "#fff",
        ...(pill ? { background: "rgba(0,0,0,0.55)", padding: "8px 22px 12px", borderRadius: 999 } : {}),
      }}
    >
      <span>renta</span>
      <span style={{ color: RED }}>.</span>
      <span style={{ color: "rgba(255,255,255,0.75)" }}>lk</span>
    </div>
  );
}

/** A listing: its own photo, full bleed, with title, price and place. */
export async function listingCard(o: { title: string; price: string; place: string; label: string; photo: string | null }) {
  return toJpeg(
    new ImageResponse(
      (
        <div style={{ display: "flex", width: "100%", height: "100%", position: "relative", background: "#111" }}>
          {o.photo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={o.photo} width={1200} height={630} style={{ position: "absolute", inset: 0, objectFit: "cover" }} alt="" />
          )}
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              background: "linear-gradient(180deg, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0) 30%, rgba(0,0,0,0.15) 50%, rgba(0,0,0,0.85) 100%)",
            }}
          />
          <div style={{ position: "absolute", top: 36, left: 44, display: "flex" }}>
            <Logo size={34} pill />
          </div>
          <div style={{ position: "absolute", left: 48, right: 48, bottom: 44, display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ display: "flex" }}>
              <div style={{ display: "flex", background: RED, color: "#fff", fontSize: 24, fontWeight: 700, padding: "6px 16px", borderRadius: 999 }}>
                {o.label} for rent
              </div>
            </div>
            <div style={{ display: "flex", color: "#fff", fontSize: 64, fontWeight: 700, letterSpacing: -2, lineHeight: 1.05 }}>
              {o.title.length > 42 ? `${o.title.slice(0, 40)}…` : o.title}
            </div>
            <div style={{ display: "flex", color: "rgba(255,255,255,0.92)", fontSize: 32, fontWeight: 700 }}>
              {o.price} · {o.place}
            </div>
          </div>
        </div>
      ),
      await options(),
    ),
  );
}

/** Home, sections, categories and city pages: a clean branded card. */
export async function pageCard(o: { title: string; subtitle: string; photo?: string | null; tint?: string }) {
  const tint = o.tint ?? "225 29 72";
  return toJpeg(
    new ImageResponse(
      (
        <div style={{ display: "flex", width: "100%", height: "100%", background: "#0b0b0c", position: "relative" }}>
          <div
            style={{
              position: "absolute",
              right: -160,
              bottom: -220,
              width: 720,
              height: 720,
              borderRadius: 999,
              background: `radial-gradient(circle, rgba(${tint.split(" ").join(",")},0.55) 0%, rgba(0,0,0,0) 70%)`,
              display: "flex",
            }}
          />
          {o.photo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={o.photo}
              width={440}
              height={440}
              style={{ position: "absolute", right: 64, top: 95, borderRadius: 40, objectFit: "cover" }}
              alt=""
            />
          )}
          <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "56px 64px", width: o.photo ? 700 : 1100 }}>
            <Logo />
            <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
              <div style={{ display: "flex", color: "#fff", fontSize: 72, fontWeight: 700, letterSpacing: -2.5, lineHeight: 1.04 }}>{o.title}</div>
              <div style={{ display: "flex", color: "rgba(255,255,255,0.7)", fontSize: 32, lineHeight: 1.3 }}>{o.subtitle}</div>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
              {(o.photo ? ["Local owners", "No booking fees"] : ["Local owners", "Call or WhatsApp", "No booking fees"]).map((t) => (
                <div key={t} style={{ display: "flex", flexShrink: 0, color: "#fff", fontSize: 20, padding: "7px 16px", borderRadius: 999, border: "1.5px solid rgba(255,255,255,0.25)" }}>
                  {t}
                </div>
              ))}
            </div>
          </div>
        </div>
      ),
      await options(),
    ),
  );
}

/** og:image entry pointing at one of the /og routes. */
export function ogImage(path: string, alt: string) {
  return [{ url: path, width: OG_SIZE.width, height: OG_SIZE.height, alt, type: "image/jpeg" }];
}
