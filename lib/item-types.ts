import "server-only";
import { cache } from "react";
import { createPublicClient } from "@/utils/supabase/public";
import {
  ALL_CATEGORIES,
  getCategory,
  getSection,
  makeItemCategory,
  type Category,
} from "@/lib/catalog";

/**
 * Item types owners suggested and an admin approved (table item_types).
 *
 * Only approved rows are readable by the public (RLS), so nothing an owner
 * types becomes a page or URL until an admin has looked at it. If the table
 * doesn't exist yet (migration not run) this returns [] and the site runs on
 * the built-in catalogue alone.
 */
export const getApprovedItemTypes = cache(async (): Promise<Category[]> => {
  const { data, error } = await createPublicClient()
    .from("item_types")
    .select("slug, noun, plural, section, synonyms")
    .eq("status", "approved")
    .limit(500);
  if (error || !data) return [];

  const builtIn = new Set(ALL_CATEGORIES.map((c) => c.slug));
  return data
    .filter((t) => t.slug && !builtIn.has(t.slug) && getSection(t.section) && t.section !== "vehicles")
    .map((t) =>
      makeItemCategory({
        slug: t.slug,
        section: t.section,
        noun: t.noun,
        plural: t.plural || t.noun,
        synonyms: (t.synonyms as string[] | null) ?? [],
      }),
    );
});

/** Built-in or approved category for a URL slug. */
export async function findCategory(slug: string): Promise<Category | null> {
  return getCategory(slug) ?? getCategory(slug, await getApprovedItemTypes());
}
