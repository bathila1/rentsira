import { Cormorant_Garamond } from "next/font/google";

/**
 * The wedding collection's display serif. Self-hosted by next/font and only
 * downloaded on pages that use the class, so the rest of the site is
 * unaffected. One weight, upright + italic, to keep it light on phones.
 */
export const weddingSerif = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500"],
  style: ["normal", "italic"],
  variable: "--font-wed",
  display: "swap",
});

/** Classes for any element that should switch into the wedding look. */
export const WEDDING = `wedding ${weddingSerif.variable}`;
