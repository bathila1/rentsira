import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./site.css";
import JsonLd from "@/components/JsonLd";
import Analytics from "@/components/Analytics";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import TabBar from "@/components/site/TabBar";
import HelpWhatsApp from "@/components/site/HelpWhatsApp";
import FooterGate from "@/components/site/FooterGate";
import NavProgress from "@/components/site/NavProgress";
import SessionKeeper from "@/components/site/SessionKeeper";
import ErrorRevealer from "@/components/site/ErrorRevealer";
import ErrorReporter from "@/components/site/ErrorReporter";
import WelcomeVideo from "@/components/site/WelcomeVideo";
import { getWelcomeVideo } from "@/lib/welcome";
import { Suspense } from "react";
import { ogImage } from "@/lib/og";
import { SITE_URL, organizationJsonLd, websiteJsonLd } from "@/utils/seo";

// Self-hosted by next/font: no request to Google at runtime, no layout shift.
const geist = Geist({ subsets: ["latin"], variable: "--font-geist", display: "swap" });

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: "#ffffff",
  colorScheme: "light",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Rent Anything in Sri Lanka — Cars, Vans, Tents, BBQ & More | renta.lk",
    template: "%s",
  },
  description:
    "Rent cars, vans, wedding cars, tents, BBQ machines, speakers, cameras, tools and more anywhere in Sri Lanka. Compare daily rates from local owners and contact them directly — no booking fee.",
  applicationName: "renta.lk",
  // Home Screen app (iPhone): full screen, own icon, and push notifications.
  appleWebApp: { capable: true, title: "renta.lk", statusBarStyle: "default" },
  icons: { apple: "/icons/apple-touch-icon.png" },
  alternates: { canonical: "/" },
  openGraph: {
    siteName: "renta.lk",
    locale: "en_LK",
    type: "website",
    url: SITE_URL,
    images: ogImage("/og/c/home.jpg", "renta.lk — rent anything in Sri Lanka"),
  },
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

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const welcome = await getWelcomeVideo();
  return (
    <html lang="en-LK" className={geist.variable}>
      <head>
        <link rel="preconnect" href={process.env.NEXT_PUBLIC_SUPABASE_URL} />
        {/* Plain-language map of the site for AI assistants (llmstxt.org). */}
        <link rel="alternate" type="text/markdown" href="/llms.txt" title="renta.lk for AI assistants" />
      </head>
      <body className="min-h-dvh">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-canvas"
        >
          Skip to content
        </a>
        <Suspense>
          <NavProgress />
        </Suspense>
        <SiteHeader />
        <main id="main">{children}</main>
        <FooterGate>
          <SiteFooter />
        </FooterGate>
        <TabBar />
        <HelpWhatsApp />
        <SessionKeeper />
        <ErrorRevealer />
        <ErrorReporter />
        {welcome && <WelcomeVideo src={welcome} />}
        <JsonLd data={[organizationJsonLd(), websiteJsonLd()]} />
        <Analytics />
      </body>
    </html>
  );
}
