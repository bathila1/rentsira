import { cache } from "react";
import { createPublicClient } from "@/utils/supabase/public";
import type { Listing } from "./listings";

/**
 * Business pages (/b/<slug>): a rental company's — or anyone's — own page on
 * renta.lk with their ads. Public reads only see approved (active) pages.
 */

export type Business = {
  id: string;
  slug: string;
  ownerId: string | null;
  name: string;
  tagline: string;
  about: string;
  logo: string | null;
  cover: string | null;
  phone: string | null;
  whatsapp: string | null;
  district: string | null;
  address: string | null;
  verified: boolean;
  createdAt: string;
};

export const BUSINESS_COLUMNS =
  "id, slug, owner_id, name, tagline, about, logo_url, cover_url, phone, whatsapp, district, address, verified, created_at";

type Row = {
  id: string; slug: string; owner_id: string | null; name: string; tagline: string | null; about: string | null;
  logo_url: string | null; cover_url: string | null; phone: string | null; whatsapp: string | null;
  district: string | null; address: string | null; verified: boolean; created_at: string;
};

export function toBusiness(r: Row): Business {
  return {
    id: r.id,
    slug: r.slug,
    ownerId: r.owner_id,
    name: r.name,
    tagline: r.tagline ?? "",
    about: r.about ?? "",
    logo: r.logo_url,
    cover: r.cover_url,
    phone: r.phone,
    whatsapp: r.whatsapp || r.phone,
    district: r.district,
    address: r.address,
    verified: !!r.verified,
    createdAt: r.created_at,
  };
}

export const businessPath = (slug: string) => `/b/${slug}`;

export const getBusiness = cache(async (slug: string): Promise<Business | null> => {
  if (!/^[a-z0-9-]{3,60}$/.test(slug)) return null;
  const { data, error } = await createPublicClient().from("businesses").select(BUSINESS_COLUMNS).eq("slug", slug).eq("status", "active").maybeSingle();
  if (error || !data) return null;
  return toBusiness(data as Row);
});

/** Every live page, for the sitemap. Empty until the migration has run. */
export async function listBusinesses(): Promise<{ slug: string; updated: string }[]> {
  const { data, error } = await createPublicClient().from("businesses").select("slug, updated_at").eq("status", "active").limit(5000);
  if (error) return [];
  return (data ?? []).map((r) => ({ slug: r.slug, updated: r.updated_at }));
}

/** The business page an ad belongs to — by its owner, or attached by an admin. */
export const getBusinessForListing = cache(async (l: Listing): Promise<{ slug: string; name: string; logo: string | null; verified: boolean } | null> => {
  const db = createPublicClient();
  const owner = l.sellerId;
  let businessId: string | null = null;
  if (l.kind === "vehicle") {
    const { data } = await db.from("listings_public").select("business_id").eq("id", l.id).maybeSingle();
    businessId = (data as { business_id?: string | null } | null)?.business_id ?? null;
  }
  const parts = [businessId ? `id.eq.${businessId}` : null, owner ? `owner_id.eq.${owner}` : null].filter(Boolean);
  if (!parts.length) return null;
  const { data, error } = await db.from("businesses").select("slug, name, logo_url, verified").eq("status", "active").or(parts.join(",")).limit(1).maybeSingle();
  if (error || !data) return null;
  return { slug: data.slug, name: data.name, logo: data.logo_url, verified: !!data.verified };
});
