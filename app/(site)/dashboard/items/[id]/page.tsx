import { notFound } from "next/navigation";
import { requireUser } from "@/lib/server/auth";
import { createUserClient } from "@/lib/server/supabase";
import { getApprovedItemTypes } from "@/lib/item-types";
import ItemForm from "../ItemForm";

export default async function EditItemPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { user, profile } = await requireUser();
  const supabase = await createUserClient();
  const [{ data: v }, approved] = await Promise.all([
    supabase
      .from("item_listings")
      .select("section, type_slug, pending_type_id, title, description, district, town, price_daily, price_weekly, price_event, quantity, delivery, image_urls")
      .eq("id", id)
      .eq("owner_id", user.id)
      .maybeSingle(),
    getApprovedItemTypes(),
  ]);
  if (!v) notFound();

  // An ad waiting on a suggested type keeps showing it as "something else".
  let newType = "";
  if (v.pending_type_id) {
    const { data: t } = await supabase.from("item_types").select("noun").eq("id", v.pending_type_id).maybeSingle();
    newType = t?.noun ?? "";
  }
  const str = (n: number | null) => (n ? String(n) : "");

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <h2 className="title-2">Edit {v.title}</h2>
      <ItemForm
        id={id}
        initial={{
          section: v.section,
          type_slug: newType ? "" : v.type_slug,
          new_type: newType,
          title: v.title ?? "",
          description: v.description ?? "",
          district: v.district ?? "",
          town: v.town ?? "",
          price_daily: str(v.price_daily),
          price_weekly: str(v.price_weekly),
          price_event: str(v.price_event),
          quantity: String(v.quantity ?? 1),
          delivery: !!v.delivery,
          image_urls: v.image_urls ?? [],
        }}
        approvedTypes={approved.map((c) => ({ slug: c.slug, noun: c.noun, plural: c.plural, section: c.section }))}
        profile={{ name: profile?.full_name ?? "", phone: profile?.phone ?? "" }}
      />
    </div>
  );
}
