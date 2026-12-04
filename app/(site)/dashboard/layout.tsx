import type { Metadata } from "next";
import Link from "next/link";
import Icon from "@/components/site/Icon";
import { requireUser } from "@/lib/server/auth";
import DashboardNav from "./DashboardNav";
import PhoneVerify from "./PhoneVerify";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Dashboard — renta.lk", robots: { index: false, follow: false } };

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, profile } = await requireUser();
  const name = profile?.full_name?.split(" ")[0] || user.email?.split("@")[0] || "there";

  return (
    <div className="relative">
      {/* Soft brand wash behind the greeting */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-56 overflow-hidden">
        <div className="absolute -top-24 -right-24 size-80 rounded-full bg-accent/10 blur-3xl" />
        <div className="absolute -top-10 left-1/3 size-56 rounded-full bg-[#fbcfe8]/40 blur-3xl" />
      </div>

      <div className="wrap relative pt-4 pb-6 sm:pt-8">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-[26px] font-bold tracking-[-0.03em] sm:text-[34px]">
            Hi, {name} <span aria-hidden="true">👋</span>
          </h1>
          {/* Only admins see this; /admin checks the role again on every page. */}
          {profile?.user_role === "admin" && (
            <Link href="/admin" className="btn btn-primary btn-sm shrink-0 gap-1.5">
              <Icon name="shield" size={16} stroke={2.2} />
              Admin panel
            </Link>
          )}
        </div>
        <DashboardNav />
        {!profile?.phone_verified && (
          <div className="mt-5">
            <PhoneVerify phone={profile?.phone ?? null} />
          </div>
        )}
        <div className="mt-6">{children}</div>
      </div>
    </div>
  );
}
