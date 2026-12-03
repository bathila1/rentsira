import type { Metadata } from "next";
import { Suspense } from "react";
import AuthShell from "../AuthShell";
import { ResetForm } from "@/components/site/AuthForms";
import { requireUser } from "@/lib/server/auth";

export const metadata: Metadata = { title: "Choose a new password — renta.lk", robots: { index: false, follow: false } };

export default async function ResetPasswordPage() {
  // The emailed link signs the user in through /auth/callback first.
  await requireUser("/reset-password");
  return (
    <Suspense>
      <AuthShell title="New password">
        <ResetForm />
      </AuthShell>
    </Suspense>
  );
}
