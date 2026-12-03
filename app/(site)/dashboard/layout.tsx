import type { Metadata } from "next";
import { requireUser } from "@/lib/server/auth";
import DashboardNav from "./DashboardNav";
import PhoneVerify from "./PhoneVerify";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Dashboard — renta.lk", robots: { index: false, follow: false } };

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, profile } = await requireUser();
  const name = profile?.full_name?.split(" ")[0] || user.email?.split("@")[0] || "there";

  return (
    <div className="wrap pt-4 sm:pt-8">
      <h1 className="title-1">Hi, {name}</h1>
      <DashboardNav />
      {!profile?.phone_verified && (
        <div className="mt-6">
          <PhoneVerify phone={profile?.phone ?? null} />
        </div>
      )}
      <div className="mt-8">{children}</div>
    </div>
  );
}
