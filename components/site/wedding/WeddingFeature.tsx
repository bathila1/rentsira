import Image from "next/image";
import Link from "next/link";
import Icon from "../Icon";
import { getVehicleCategory } from "@/lib/catalog";
import { findListings } from "@/lib/listings";
import { weddingSerif } from "./font";
import { RingsMark } from "./Art";
import mercedes from "@/public/wedding-car/mercedes-golden-hour.jpg";

const POST_WEDDING = "/dashboard/listings/new?type=wedding";

/**
 * Home page: the Wedding Collection, right after the section cards. A
 * golden-hour wedding car photo with the serif title over a dark fade, and
 * two buttons: browse the collection, or add your own car.
 *
 * The whole card opens the collection (a stretched link underneath), while
 * the buttons sit above it — links can't be nested.
 */
export default async function WeddingFeature() {
  const category = getVehicleCategory("wedding-car-rent");
  if (!category) return null;
  const { total } = await findListings({ category, limit: 1 });

  return (
    <div
      className={`${weddingSerif.variable} wed-sheen group relative isolate flex min-h-[270px] items-end overflow-hidden rounded-[28px] bg-[#0e0c08] sm:items-center`}
    >
      <Image
        src={mercedes}
        alt=""
        fill
        placeholder="blur"
        sizes="(min-width: 1280px) 1200px, 100vw"
        className="-z-20 object-cover object-[78%_center] transition duration-700 ease-out [@media(hover:hover)]:group-hover:scale-[1.03]"
      />
      <span
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgb(14_12_8/0.05)_0%,rgb(14_12_8/0.6)_40%,rgb(14_12_8/0.95)_82%)] sm:bg-[linear-gradient(90deg,rgb(14_12_8/0.9)_0%,rgb(14_12_8/0.55)_40%,rgb(14_12_8/0)_68%)]"
      />
      <Link href="/wedding-car-rent" aria-label="See all wedding cars" className="absolute inset-0 z-[1] rounded-[28px]" />

      <div className="pointer-events-none relative z-[2] flex flex-col gap-2.5 px-6 py-6 sm:px-9">
        <span className="text-[11px] font-semibold tracking-[0.28em] text-[#e9d39a] uppercase">
          The Wedding Collection{total > 0 ? ` · ${total} available` : ""}
        </span>
        <span className="font-wed text-[38px] leading-[0.98] text-[#f6efe0] sm:text-[52px]">
          Wedding <span className="italic gold-text">cars</span>
        </span>
        <div className="pointer-events-auto mt-1.5 flex flex-wrap items-center gap-2.5">
          <Link href="/wedding-car-rent" className="btn btn-gold btn-sm">
            See all <Icon name="arrowRight" size={16} stroke={2.2} className="transition group-hover:translate-x-0.5" />
          </Link>
          <Link href={POST_WEDDING} className="btn btn-ghost-light btn-sm bg-[rgb(14_12_8/0.35)] backdrop-blur-sm">
            <RingsMark size={16} /> Add your car — free
          </Link>
        </div>
      </div>
    </div>
  );
}
