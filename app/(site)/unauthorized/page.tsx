import type { Metadata } from "next";
import Link from "next/link";
import Icon from "@/components/site/Icon";

export const metadata: Metadata = { title: "No access — renta.lk", robots: { index: false, follow: false } };

/** Where admin-only pages send everyone else (and suspended accounts). */
export default function Unauthorized() {
  return (
    <section className="wrap flex min-h-[60svh] max-w-md flex-col items-center justify-center gap-4 py-14 text-center">
      <span className="flex size-16 items-center justify-center rounded-[22px] bg-accent-soft text-accent-ink">
        <Icon name="shield" size={30} stroke={1.8} />
      </span>
      <h1 className="title-1">This page isn’t for your account</h1>
      <p className="text-[15px] leading-relaxed text-ink-2">
        It’s only open to renta.lk admins. If you think this is a mistake, sign out and sign in again with your admin account.
      </p>
      <div className="mt-2 flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row">
        <Link href="/dashboard" className="btn btn-primary">Go to my dashboard</Link>
        <Link href="/" className="btn btn-quiet">Back to home</Link>
      </div>
    </section>
  );
}
