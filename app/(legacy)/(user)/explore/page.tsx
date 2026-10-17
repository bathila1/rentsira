import { permanentRedirect } from "next/navigation";
import { categoryForType, getDistrict, slugify } from "@/lib/catalog";

/** v1 browse page → v2 search, carrying the filters that still mean something. */
export default async function LegacyExploreRedirect({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const pick = (k: string) => {
    const v = sp[k];
    return (Array.isArray(v) ? v[0] : v) ?? "";
  };

  const params = new URLSearchParams();
  const type = pick("type");
  if (type) {
    const c = categoryForType(type);
    if (c.slug !== "vehicle-rent") params.set("category", c.slug);
  }
  const district = getDistrict(slugify(pick("district")));
  if (district) params.set("district", district.slug);
  const q = [pick("make"), pick("model")].filter(Boolean).join(" ").replace(/[^a-z0-9 ]/gi, "").slice(0, 60);
  if (q) params.set("q", q);

  const qs = params.toString();
  permanentRedirect(qs ? `/search?${qs}` : "/search");
}
