import type { Metadata } from "next";
import { Suspense } from "react";
import AuthShell from "../AuthShell";
import { LoginForm } from "@/components/site/AuthForms";

export const metadata: Metadata = { title: "Sign in — renta.lk", robots: { index: false, follow: false } };

export default function LoginPage() {
  return (
    <AuthShell title="Welcome back" subtitle="Sign in to manage your listings and requests.">
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
