import type { Metadata } from "next";
import { ogImage } from "@/lib/og";
import PostPicker from "./PostPicker";

export const metadata: Metadata = {
  title: "Post a Free Rental Ad in Sri Lanka — Vehicles, Tents, BBQ & More | renta.lk",
  description:
    "Rent out your car, van, tent, BBQ machine, speaker, camera or tools on renta.lk. Free to post, renters call you directly, and you can boost your ad to the top any time.",
  alternates: { canonical: "/get-started" },
  openGraph: { title: "Post a free rental ad on renta.lk", url: "/get-started", images: ogImage("/og/c/post.jpg", "Post a free rental ad on renta.lk") },
};

/** Step 1 of posting an ad. Steps 2–3 live in the dashboard forms. */
export default function GetStartedPage() {
  return (
    <section className="wrap pt-3 sm:pt-8">
      <PostPicker />
    </section>
  );
}
