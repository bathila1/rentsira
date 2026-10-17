import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import { Logo } from "@/components/site/SiteHeader";
import AdminNav from "./AdminNav";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user } = await requireAdmin();
  return (
    <div className="flex min-h-dvh flex-col lg:flex-row">
      <aside className="border-b border-line bg-surface lg:sticky lg:top-0 lg:h-dvh lg:w-64 lg:shrink-0 lg:border-r lg:border-b-0">
        <div className="flex items-center justify-between gap-3 px-5 py-4">
          <Link href="/admin" className="flex items-center gap-2 text-ink">
            <Logo />
            <span className="rounded-md bg-accent px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-white">ADMIN</span>
          </Link>
          <Link href="/" className="text-[13px] text-ink-2 hover:text-ink lg:hidden">Site ↗</Link>
        </div>
        <AdminNav />
        <div className="hidden px-5 pt-6 text-[12px] text-ink-2 lg:block">
          <p className="truncate">{user.email}</p>
          <Link href="/" className="mt-2 inline-block hover:text-ink">← Back to site</Link>
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-5 py-6 sm:px-8 sm:py-8">{children}</main>
    </div>
  );
}
