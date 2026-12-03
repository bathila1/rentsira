import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import { Logo } from "@/components/site/SiteHeader";
import AdminNav from "./AdminNav";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user } = await requireAdmin();

  // Every admin page reads through the service-role client. Without the key,
  // explain the fix instead of crashing with a stack trace.
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return (
      <div className="wrap flex min-h-dvh items-center justify-center py-10">
        <div className="card flex max-w-md flex-col gap-3 p-6">
          <Logo />
          <h1 className="text-[20px] font-bold tracking-[-0.02em]">Admin needs one server key</h1>
          <p className="text-[14px] leading-relaxed text-ink-2">
            Add <code className="rounded bg-sunken px-1.5 py-0.5 text-ink">SUPABASE_SERVICE_ROLE_KEY</code> to{" "}
            <code className="rounded bg-sunken px-1.5 py-0.5 text-ink">.env.local</code> (and to Vercel’s environment
            variables), then restart the server. Find it in Supabase → Project Settings → API → <em>service_role</em>.
          </p>
          <p className="text-[13px] text-ink-2">Keep it secret: never put it in a variable starting with NEXT_PUBLIC_.</p>
          <Link href="/" className="btn btn-quiet btn-sm self-start">← Back to site</Link>
        </div>
      </div>
    );
  }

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
