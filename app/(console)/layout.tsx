import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "../(site)/site.css";
import ErrorRevealer from "@/components/site/ErrorRevealer";
import ErrorReporter from "@/components/site/ErrorReporter";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist", display: "swap" });

export const viewport: Viewport = { width: "device-width", initialScale: 1 };
export const metadata: Metadata = {
  title: "Admin — renta.lk",
  robots: { index: false, follow: false, nocache: true },
  appleWebApp: { capable: true, title: "renta.lk", statusBarStyle: "default" },
  icons: { apple: "/icons/apple-touch-icon.png" },
};

/** Separate root layout for the admin console: no public header, footer or tab bar. */
export default function ConsoleLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={geist.variable}>
      <body className="min-h-dvh">
        {children}
        <ErrorRevealer />
        <ErrorReporter />
      </body>
    </html>
  );
}
