import type { Metadata } from "next";
import AuthShell from "../AuthShell";
import { ForgotForm } from "@/components/site/AuthForms";

export const metadata: Metadata = { title: "Reset your password — renta.lk", robots: { index: false, follow: false } };

export default function ForgotPasswordPage() {
  return (
    <AuthShell title="Reset password" subtitle="We’ll email you a link to choose a new one.">
      <ForgotForm />
    </AuthShell>
  );
}
