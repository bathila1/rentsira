import { requireUser } from "@/lib/server/auth";
import { getApprovedItemTypes } from "@/lib/item-types";
import { getCategory, getSection } from "@/lib/catalog";
import ItemForm from "../ItemForm";

export default async function NewItemPage({ searchParams }: { searchParams: Promise<{ section?: string; type?: string; other?: string }> }) {
  const sp = await searchParams;
  const { profile } = await requireUser("/dashboard/items/new");
  const approved = await getApprovedItemTypes();

  // Pre-select what the owner clicked "Post a free ad" from, if it's valid.
  const section = getSection(sp.section ?? "");
  const type = getCategory(sp.type ?? "", approved);
  const sectionSlug = section && section.slug !== "vehicles" ? section.slug : "";
  const typeSlug = type && type.kind === "item" && type.section === sectionSlug ? type.slug : "";

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <h1 className="sr-only">Post a free ad</h1>
      <ItemForm
        id={null}
        initial={{ section: sectionSlug, type_slug: typeSlug }}
        approvedTypes={approved.map((c) => ({ slug: c.slug, noun: c.noun, plural: c.plural, section: c.section }))}
        profile={{ name: profile?.full_name ?? "", phone: profile?.phone ?? "" }}
        other={sp.other === "1"}
      />
    </div>
  );
}
