import type { Metadata } from "next";
import NearMe from "./NearMe";

export const metadata: Metadata = {
  title: "Rentals near me — renta.lk",
  robots: { index: false, follow: true },
};

export default function NearPage() {
  return <NearMe />;
}
