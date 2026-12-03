"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { Alert, Field, Spinner, Turnstile, revealFirstError } from "./forms";
import { profileSchema } from "@/lib/validation";

/** Only same-site paths; blocks //evil.com and https://evil.com. */
function safeNext(v: string | null, fallback = "/dashboard") {
  if (!v || !v.startsWith("/") || v.startsWith("//") || v.includes("\\")) return fallback;
  return v;
}

const GoogleMark = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.57c2.08-1.92 3.27-4.74 3.27-8.09z" />
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z" />
    <path fill="#FBBC05" d="M5.84 14.09A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.43.34-2.09V7.07H2.18A11 11 0 0 0 1 12c0 1.78.43 3.45 1.18 4.93l3.66-2.84z" />
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.07l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z" />
  </svg>
);

function GoogleButton({ next }: { next: string }) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await createClient().auth.signInWithOAuth({
          provider: "google",
          options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
        });
      }}
      className="btn btn-quiet w-full"
    >
      {busy ? <Spinner /> : <GoogleMark />} Continue with Google
    </button>
  );
}

/** Password with a show/hide toggle — fewer typos on phone keyboards. */
function PasswordInput({
  id,
  value,
  onChange,
  autoComplete,
}: {
  id?: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  autoComplete: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <span className="relative block">
      <input
        id={id}
        type={show ? "text" : "password"}
        required
        autoComplete={autoComplete}
        value={value}
        onChange={onChange}
        className="field pr-16"
      />
      <button
        type="button"
        onClick={() => setShow((v) => !v)}
        className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full px-2.5 py-1 text-[13px] font-semibold text-ink-2 hover:text-ink"
      >
        {show ? "Hide" : "Show"}
      </button>
    </span>
  );
}

/** "New to renta.lk? Create a free account" — swaps tabs, keeps ?next. */
function SwitchAccount({ to, next }: { to: "login" | "register"; next: string }) {
  const qs = next !== "/dashboard" ? `?next=${encodeURIComponent(next)}` : "";
  return (
    <div className="flex flex-col gap-3 border-t border-line pt-4">
      <p className="text-center text-[14px] text-ink-2">{to === "register" ? "New to renta.lk?" : "Already have an account?"}</p>
      <Link href={`/${to}${qs}`} replace className="btn btn-quiet w-full">
        {to === "register" ? "Create a free account" : "Sign in instead"}
      </Link>
    </div>
  );
}

function Divider({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-3 text-[12px] text-ink-2">
      <span className="h-px flex-1 bg-line" /> {label} <span className="h-px flex-1 bg-line" />
    </div>
  );
}

export function LoginForm() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [captcha, setCaptcha] = useState<string>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const failed = useSearchParams().get("error");

  return (
    <div className="flex flex-col gap-4">
      {failed && <Alert>That sign-in link didn’t work. Please try again.</Alert>}
      {error && <Alert>{error}</Alert>}
      <GoogleButton next={next} />
      <Divider label="or" />
      <form
        className="flex flex-col gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          const { error } = await createClient().auth.signInWithPassword({
            email: email.trim().toLowerCase(),
            password,
            options: captcha ? { captchaToken: captcha } : undefined,
          });
          if (error) {
            // One message for every failure, so the form can't be used to
            // discover which emails have accounts.
            setError("Email or password is incorrect.");
            revealFirstError();
            setBusy(false);
            return;
          }
          router.replace(next);
          router.refresh();
        }}
      >
        <Field label="Email">
          <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="field" />
        </Field>
        <div className="flex flex-col gap-1.5">
          <span className="flex items-center justify-between text-[13px] font-medium text-ink-2">
            <label htmlFor="login-password">Password</label>
            <Link href="/forgot-password" className="font-semibold text-accent-ink hover:underline">Forgot?</Link>
          </span>
          <PasswordInput id="login-password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
        </div>
        <Turnstile onToken={setCaptcha} />
        <button type="submit" disabled={busy} className="btn btn-primary w-full">
          {busy && <Spinner />} Sign in
        </button>
      </form>
      <SwitchAccount to="register" next={next} />
    </div>
  );
}

export function RegisterForm() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const [form, setForm] = useState({ full_name: "", phone: "", phoneWhatsapp: "", email: "", password: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [captcha, setCaptcha] = useState<string>();
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <div className="flex flex-col gap-4">
      {error && <Alert>{error}</Alert>}
      <GoogleButton next={next} />
      <Divider label="or" />
      <form
        noValidate className="flex flex-col gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setError("");
          const errs: Record<string, string> = {};
          const parsed = profileSchema.safeParse(form);
          if (!parsed.success) for (const i of parsed.error.issues) errs[String(i.path[0])] ??= i.message;
          const email = form.email.trim().toLowerCase();
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errs.email = "Enter a valid email";
          if (form.password.length < 8) errs.password = "Use at least 8 characters";
          setErrors(errs);
          if (Object.keys(errs).length || !parsed.success) {
            revealFirstError();
            return;
          }

          setBusy(true);
          const supabase = createClient();
          const { error: fnError } = await supabase.functions.invoke("sign-up-seller", {
            body: {
              email,
              password: form.password,
              name: parsed.data.full_name,
              phone: parsed.data.phone,
              phoneWhatsapp: parsed.data.phoneWhatsapp || parsed.data.phone,
            },
          });
          if (fnError) {
            setError("We couldn’t create that account. If you already have one, sign in instead.");
            revealFirstError();
            setBusy(false);
            return;
          }
          const { error: signInError } = await supabase.auth.signInWithPassword({
            email,
            password: form.password,
            options: captcha ? { captchaToken: captcha } : undefined,
          });
          if (signInError) {
            router.replace("/login?next=" + encodeURIComponent(next));
            return;
          }
          router.replace(next);
          router.refresh();
        }}
      >
        <Field label="Your name" error={errors.full_name}>
          <input required autoComplete="name" value={form.full_name} onChange={set("full_name")} className="field" />
        </Field>
        <Field label="Mobile number" error={errors.phone}>
          <input required type="tel" inputMode="tel" autoComplete="tel" placeholder="077 123 4567" value={form.phone} onChange={set("phone")} className="field" />
        </Field>
        <Field label="Email" error={errors.email}>
          <input required type="email" autoComplete="email" value={form.email} onChange={set("email")} className="field" />
        </Field>
        <Field label="Password (8+ characters)" error={errors.password}>
          <PasswordInput value={form.password} onChange={set("password")} autoComplete="new-password" />
        </Field>
        <Turnstile onToken={setCaptcha} />
        <button type="submit" disabled={busy} className="btn btn-primary w-full">
          {busy && <Spinner />} Create account
        </button>
        <p className="text-center text-[12px] text-ink-2">
          By continuing you agree to the <Link href="/terms" className="underline">Terms</Link> and <Link href="/privacy-policy" className="underline">Privacy Policy</Link>.
        </p>
      </form>
      <SwitchAccount to="login" next={next} />
    </div>
  );
}

export function ForgotForm() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [captcha, setCaptcha] = useState<string>();

  if (sent) {
    return <Alert tone="success">If an account exists for that email, a reset link is on its way. Check your inbox.</Alert>;
  }
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        await createClient().auth.resetPasswordForEmail(email.trim().toLowerCase(), {
          redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
          captchaToken: captcha,
        });
        // Same response whether or not the email exists.
        setSent(true);
      }}
    >
      <Field label="Email">
        <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="field" />
      </Field>
      <Turnstile onToken={setCaptcha} />
      <button type="submit" disabled={busy} className="btn btn-primary w-full">{busy && <Spinner />} Send reset link</button>
    </form>
  );
}

export function ResetForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (password.length < 8) return setError("Use at least 8 characters.");
        setBusy(true);
        const { error } = await createClient().auth.updateUser({ password });
        if (error) {
          setError("That reset link has expired. Request a new one.");
          setBusy(false);
          return;
        }
        router.replace("/dashboard");
        router.refresh();
      }}
    >
      {error && <Alert>{error}</Alert>}
      <Field label="New password (8+ characters)">
        <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
      </Field>
      <button type="submit" disabled={busy} className="btn btn-primary w-full">{busy && <Spinner />} Save password</button>
    </form>
  );
}
