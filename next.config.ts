import type { NextConfig } from "next";

/**
 * Content Security Policy.
 *
 * `script-src` keeps 'unsafe-inline'/'unsafe-eval' because Next.js injects
 * inline bootstrap scripts. Locking those down properly needs a per-request
 * nonce, which forces every page to render dynamically and would undo the
 * caching work elsewhere in this app. Restricting the *hosts* scripts may load
 * from still blocks the main injection routes, so this is the useful trade.
 */
const isDev = process.env.NODE_ENV !== "production";

const SUPABASE_HOST = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").hostname || "*.supabase.co";
  } catch {
    return "*.supabase.co";
  }
})();

const csp = [
  "default-src 'self'",
  // 'unsafe-eval' is only needed by the dev server's hot reload, never in
  // production. Turnstile (bot check) loads from challenges.cloudflare.com.
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://challenges.cloudflare.com https://www.googletagmanager.com`,
  // fonts.googleapis.com serves the Syne + DM Sans stylesheet, and the font
  // files themselves come from fonts.gstatic.com. Both must be allowed or the
  // brand typography silently falls back to the system sans-serif.
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  // Vehicle photos live in Supabase storage; placehold.co and jsdelivr are used
  // for fallback/OG artwork.
  // tile.openstreetmap.org: map tiles for the location picker (Leaflet).
  "img-src 'self' data: blob: https://*.supabase.co https://placehold.co https://cdn.jsdelivr.net https://tile.openstreetmap.org https://*.google-analytics.com https://www.googletagmanager.com https://badge.tourist.com",
  // Supabase REST + realtime; Google Analytics hits.
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com",
  // The welcome video: our own storage bucket, or a file in /public.
  "media-src 'self' blob: https://*.supabase.co",
  // The vehicle detail page embeds a Google Maps preview.
  "frame-src https://maps.google.com https://www.google.com https://challenges.cloudflare.com",
  "object-src 'none'",
  "base-uri 'self'",
  // PayHere's hosted checkout receives the payment form POST.
  "form-action 'self' https://www.payhere.lk https://sandbox.payhere.lk",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  // Belt and braces with frame-ancestors above, for older browsers.
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    // Geolocation stays enabled for the "Nearby Vehicles" feature.
    value:
      "camera=(), microphone=(), geolocation=(self), payment=(), usb=(), interest-cohort=()",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  { key: "X-DNS-Prefetch-Control", value: "on" },
];

const nextConfig: NextConfig = {
  // Do not advertise the framework version to attackers.
  poweredByHeader: false,
  compress: true,

  // Cloudflare Turnstile's SITE key is public by design (it is embedded in
  // every page that shows the widget), so it is copied into the browser
  // bundle here. The SECRET key is only ever read on the server.
  env: {
    NEXT_PUBLIC_TURNSTILE_SITE_KEY:
      process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || process.env.CLOUDFLARE_TURNSTILE_SITE_KEY || "",
  },

  experimental: {
    agentUpgrade: "security",
    serverActions: {
      // Photos are resized in the browser before upload, one per request,
      // so 5 MB is generous. Vercel caps request bodies at 4.5 MB anyway.
      bodySizeLimit: "5mb",
    },
  },

  images: {
    // Uploaded SVGs could otherwise carry scripts; the per-image CSP below is
    // the documented mitigation and sandboxes them.
    dangerouslyAllowSVG: true,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    formats: ["image/avif", "image/webp"],
    // Vehicle photos never change once uploaded, so cache the optimised
    // derivatives hard (30 days) instead of re-encoding them constantly.
    minimumCacheTTL: 2592000,
    remotePatterns: [
      {
        // Only this project's storage — not every Supabase project — so the
        // image optimiser can't be used as a free proxy for other sites.
        protocol: "https",
        hostname: SUPABASE_HOST,
        port: "",
        pathname: "/storage/v1/object/public/**",
      },
      {
        protocol: "https",
        hostname: "placehold.co",
        port: "",
        pathname: "/**",
      },
      {
        // Optional section-image mirror (lib/images.ts): our repo only.
        protocol: "https",
        hostname: "cdn.jsdelivr.net",
        port: "",
        pathname: "/gh/bathila1/**",
      },
    ],
  },

  /**
   * v1 landing pages → v2. 308s, so the rankings the old /rent pages earned
   * pass to their replacements.
   */
  async redirects() {
    const typeToCategory: Record<string, string> = {
      car: "car-rent",
      van: "van-rent",
      "wedding-hire": "wedding-car-rent",
      bus: "bus-rent",
      bike: "bike-rent",
      "3wheel": "tuk-tuk-rent",
      lorry: "lorry-rent",
      truck: "lorry-rent",
      trailer: "vehicle-rent",
      other: "vehicle-rent",
    };
    return [
      ...Object.entries(typeToCategory).map(([type, category]) => ({
        source: `/rent/:district/${type}`,
        destination: `/${category}/:district`,
        permanent: true,
      })),
      { source: "/rent/:district/:type", destination: "/vehicle-rent/:district", permanent: true },
      { source: "/rent/:district", destination: "/vehicle-rent/:district", permanent: true },
      { source: "/rent", destination: "/vehicle-rent", permanent: true },
      // v1 seller area and booking form → v2.
      { source: "/seller/dashboard", destination: "/dashboard", permanent: true },
      { source: "/seller/vehicles/upload", destination: "/dashboard/listings/new", permanent: true },
      { source: "/seller/vehicles/edit/images/:id", destination: "/dashboard/listings/:id", permanent: true },
      { source: "/seller/vehicles/edit/:id", destination: "/dashboard/listings/:id", permanent: true },
      { source: "/seller/profile/edit", destination: "/dashboard/profile", permanent: true },
      { source: "/seller/:path*", destination: "/dashboard", permanent: true },
      { source: "/book", destination: "/request", permanent: true },
      // "Baby & Kids" was removed (no ads were ever posted there): its old
      // pages go home instead of showing "not found".
      ...["baby-kids", "baby-stroller-rent", "baby-car-seat-rent", "baby-cot-rent", "high-chair-rent", "baby-carrier-rent", "baby-walker-rent", "kids-ride-on-car-rent"].flatMap((slug) => [
        { source: `/${slug}`, destination: "/", permanent: true },
        { source: `/${slug}/:path*`, destination: "/", permanent: true },
      ]),
    ];
  },

  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
      {
        // The notification service worker must never be served stale.
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
};

export default nextConfig;
