import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./site.css";
import JsonLd from "@/components/JsonLd";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import TabBar from "@/components/site/TabBar";
import { SITE_URL, organizationJsonLd, websiteJsonLd } from "@/utils/seo";

// Self-hosted by next/font: no request to Google at runtime, no layout shift.
const geist = Geist({ subsets: ["latin"], variable: "--font-geist", display: "swap" });

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f5f7" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Rent a Car in Sri Lanka — Cars, Vans & Wedding Cars | renta.lk",
    template: "%s",
  },
  description:
    "Rent a car, van, wedding car or bus anywhere in Sri Lanka. Compare daily rates from local owners, with or without a driver, and contact them directly — no booking fee.",
  applicationName: "renta.lk",
  alternates: { canonical: "/" },
  openGraph: { siteName: "renta.lk", locale: "en_LK", type: "website", url: SITE_URL },
  twitter: { card: "summary_large_image" },
  // Google Search Console ownership — keep permanently.
  verification: { google: "JfgbAIsL_MvSBs1zpvzWiqp613HoluGAGRxYGJKJ07Y" },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
  },
  formatDetection: { telephone: true },
};

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-LK" className={geist.variable}>
      <head>
        <link rel="preconnect" href={process.env.NEXT_PUBLIC_SUPABASE_URL} />
      </head>
      <body className="min-h-dvh">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-canvas"
        >
          Skip to content
        </a>
        <SiteHeader />
        <main id="main">{children}</main>
        <SiteFooter />
        <TabBar />
        <JsonLd data={[organizationJsonLd(), websiteJsonLd()]} />
      </body>
    </html>
  );
}
