import type { Metadata } from "next";
import { Suspense } from "react";
import AuthShell from "../AuthShell";
import { ForgotForm } from "@/components/site/AuthForms";

export const metadata: Metadata = { title: "Reset your password — renta.lk", robots: { index: false, follow: false } };

export default function ForgotPasswordPage() {
  return (
    <Suspense>
      <AuthShell title="Reset password">
        <ForgotForm />
      </AuthShell>
    </Suspense>
  );
}
