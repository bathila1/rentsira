import Script from "next/script";

/**
 * Google Analytics 4 (gtag.js), loaded after the page becomes interactive so
 * it never slows the first paint. GA4's enhanced measurement records the
 * client-side page changes (Next.js <Link> navigations) on its own.
 *
 * Production only: local dev and preview builds would otherwise pollute the
 * numbers. NEXT_PUBLIC_GA_ID overrides the default property.
 */
const GA_ID = process.env.NEXT_PUBLIC_GA_ID || "G-17B03JK68T";

export default function Analytics() {
  if (process.env.NODE_ENV !== "production" || process.env.VERCEL_ENV === "preview") return null;
  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
      <Script id="ga4" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${GA_ID}');`}
      </Script>
    </>
  );
}
