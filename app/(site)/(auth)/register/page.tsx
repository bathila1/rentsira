import type { Metadata } from "next";
import { Suspense } from "react";
import AuthShell from "../AuthShell";
import { RegisterForm } from "@/components/site/AuthForms";

export const metadata: Metadata = { title: "Create an account — renta.lk", robots: { index: false, follow: true } };

export default function RegisterPage() {
  return (
    <Suspense>
      <AuthShell mode="register">
        <RegisterForm />
      </AuthShell>
    </Suspense>
  );
}
