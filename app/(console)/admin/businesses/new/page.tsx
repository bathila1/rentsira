import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import BusinessForm from "@/components/site/BusinessForm";

export default async function AdminNewBusiness() {
  await requireAdmin();
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
      <div className="flex flex-col gap-1">
        <Link href="/admin/businesses" className="text-[13px] text-ink-2 hover:text-ink">← Business pages</Link>
        <h1 className="title-1">New page for a customer</h1>
        <p className="text-[14px] text-ink-2">It goes live straight away. Then use “Post ad for them” to add their vehicles. When they sign up and verify this phone number, the page and its ads move into their account.</p>
      </div>
      <BusinessForm admin={{ id: null }} />
    </div>
  );
}
