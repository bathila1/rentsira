import type { Metadata } from "next";
import { Suspense } from "react";
import AuthShell from "../AuthShell";
import { RegisterForm } from "@/components/site/AuthForms";

export const metadata: Metadata = { title: "Create an account — renta.lk", robots: { index: false, follow: true } };

export default function RegisterPage() {
  return (
    <AuthShell title="List on renta.lk" subtitle="Free to join. Your first listing goes live in minutes.">
      <Suspense>
        <RegisterForm />
      </Suspense>
    </AuthShell>
  );
}
