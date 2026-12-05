import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/server/auth";
import { createServiceClient } from "@/lib/server/supabase";
import BusinessForm from "@/components/site/BusinessForm";

export default async function AdminEditBusiness({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { data: b } = await createServiceClient().from("businesses").select("*").eq("id", id).maybeSingle();
  if (!b) notFound();
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
      <div className="flex flex-col gap-1">
        <Link href="/admin/businesses" className="text-[13px] text-ink-2 hover:text-ink">← Business pages</Link>
        <h1 className="title-1">{b.name}</h1>
      </div>
      <BusinessForm
        admin={{ id: b.id }}
        initial={{
          name: b.name, slug: b.slug, tagline: b.tagline ?? "", about: b.about ?? "", logo_url: b.logo_url ?? "",
          cover_url: b.cover_url ?? "", phone: b.phone ?? "", whatsapp: b.whatsapp ?? "", district: b.district ?? "", address: b.address ?? "",
        }}
      />
    </div>
  );
}
