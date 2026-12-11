"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { Alert, Field, OtpInput, Spinner, revealFirstError, useCountdown, useTurnstile } from "./forms";
import Icon from "./Icon";
import { sendPasswordReset, sendSignInCode, signInWithEmail, verifySignInCode } from "@/app/(site)/(auth)/actions";
import { prettyPhone } from "@/lib/phone-account";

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

/** Email + password (and Google): kept for people who signed up that way. */
function EmailLoginForm() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const human = useTurnstile();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  return (
    <div className="flex flex-col gap-4">
      {error && <Alert>{error}</Alert>}
      <GoogleButton next={next} />
      <Divider label="or" />
      <form
        className="flex flex-col gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          const token = await human.take();
          const r = await signInWithEmail(email, password, token);
          if (!r.ok) {
            setError(r.error);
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
        {human.widget}
        <button type="submit" disabled={busy || !human.ready} className="btn btn-primary w-full">
          {busy && <Spinner />} Sign in
        </button>
      </form>
    </div>
  );
}

/**
 * Sign in or create an account with a mobile number and a texted code — no
 * password. "register" also asks for a name up front; "login" asks for it
 * only if the number turns out to be new.
 */
function PhoneAuthForm({ mode, onSignedIn }: { mode: "login" | "register"; onSignedIn?: () => void }) {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [code, setCode] = useState("");
  // number → type your number (and name); code → type the code;
  // name → the number is new: what should we call you?
  const [step, setStep] = useState<"number" | "code" | "name">("number");
  const [emailAccount, setEmailAccount] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [left, setLeft] = useCountdown();
  const human = useTurnstile();

  async function sendCode() {
    setError("");
    const errs: Record<string, string> = {};
    if (mode === "register" && name.trim().length < 2) errs.full_name = "Enter your name";
    if (!phone.trim()) errs.phone = "Enter your mobile number";
    setErrors(errs);
    if (Object.keys(errs).length) return revealFirstError();

    setBusy(true);
    const r = await sendSignInCode(phone, await human.take());
    setBusy(false);
    if (!r.ok) {
      if (r.fields && Object.keys(r.fields).length) {
        setErrors(r.fields);
        setStep("number");
        revealFirstError();
      } else setError(r.error);
      return;
    }
    setSentTo(r.phone ?? phone);
    setCode("");
    setStep("code");
    setLeft(60);
  }

  async function verify(value: string, withName?: string) {
    setError("");
    setBusy(true);
    const r = await verifySignInCode({ phone: sentTo, code: value, name: withName });
    if (r.ok) {
      if (onSignedIn) {
        setBusy(false);
        onSignedIn();
        return;
      }
      router.replace(next);
      router.refresh();
      return; // stays busy while the next page loads
    }
    setBusy(false);
    if (r.needName) {
      setEmailAccount(!!r.emailAccount);
      if (r.fields) setErrors(r.fields);
      setStep("name");
      return;
    }
    if (r.fields?.phone) {
      setErrors(r.fields);
      setStep("number");
      return;
    }
    setCode("");
    setError(r.error);
  }

  // The code is complete: in "register" the name is already known.
  const submitCode = (value: string) => void verify(value, mode === "register" ? name : undefined);

  return (
    <div className="flex flex-col gap-4">
      {error && <Alert>{error}</Alert>}

      {step === "number" && (
        <form
          noValidate
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            void sendCode();
          }}
        >
          {mode === "register" && (
            <Field label="Your name" error={errors.full_name}>
              <input autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} className="field" />
            </Field>
          )}
          <Field label="Mobile number" error={errors.phone} hint="We’ll text you a 6-digit code. No password needed.">
            <input type="tel" inputMode="tel" autoComplete="tel" placeholder="077 123 4567" value={phone} onChange={(e) => setPhone(e.target.value)} className="field" />
          </Field>
          <button type="submit" disabled={busy || !human.ready} className="btn btn-primary w-full">
            {busy && <Spinner />} {mode === "register" ? "Create account" : "Send code"}
          </button>
          {mode === "register" && (
            <p className="text-center text-[12px] text-ink-2">
              By continuing you agree to the <Link href="/terms" className="underline">Terms</Link> and <Link href="/privacy-policy" className="underline">Privacy Policy</Link>.
            </p>
          )}
        </form>
      )}

      {step === "code" && (
        <div className="flex flex-col gap-4 [animation:card-in_.3s_ease-out]">
          <div className="flex flex-col items-center gap-1.5 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-accent-soft text-accent">
              <Icon name="shield" size={24} stroke={2} />
            </span>
            <h2 className="text-[18px] font-semibold tracking-[-0.015em]">Enter the code</h2>
            <p className="text-[14px] text-ink-2">
              We texted a 6-digit code to <strong className="text-ink">{prettyPhone(sentTo)}</strong>.{" "}
              <button type="button" onClick={() => { setStep("number"); setError(""); }} className="font-semibold text-accent-ink underline underline-offset-2">
                Change number
              </button>
            </p>
          </div>
          <OtpInput
            value={code}
            disabled={busy}
            onChange={(v) => {
              setCode(v);
              if (v.length === 6) submitCode(v);
            }}
          />
          <button type="button" disabled={busy || code.length !== 6} onClick={() => submitCode(code)} className="btn btn-primary w-full">
            {busy && <Spinner />} {mode === "register" ? "Verify and create account" : "Sign in"}
          </button>
          <div className="flex justify-center">
            {left > 0 ? (
              <span className="text-[13px] text-ink-2">Didn’t get it? You can resend in {left}s</span>
            ) : (
              <button type="button" disabled={busy || !human.ready} onClick={sendCode} className="text-[14px] font-semibold text-accent-ink disabled:text-ink-2">
                Resend code
              </button>
            )}
          </div>
        </div>
      )}

      {step === "name" && (
        <form
          noValidate
          className="flex flex-col gap-4 [animation:card-in_.3s_ease-out]"
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim().length < 2) {
              setErrors({ full_name: "Enter your name" });
              return revealFirstError();
            }
            void verify(code, name);
          }}
        >
          <div className="flex flex-col gap-1 text-center">
            <h2 className="text-[18px] font-semibold tracking-[-0.015em]">Welcome to renta.lk</h2>
            <p className="text-[14px] text-ink-2">
              <strong className="text-ink">{prettyPhone(sentTo)}</strong> is verified. What should we call you?
            </p>
          </div>
          {emailAccount && (
            <Alert tone="info">
              This number is on an older account that signs in with email. To use that account,{" "}
              <button type="button" onClick={() => router.replace(`/login?method=email${next !== "/dashboard" ? `&next=${encodeURIComponent(next)}` : ""}`)} className="font-semibold underline">
                sign in with email
              </button>{" "}
              — or continue to create a new account.
            </Alert>
          )}
          <Field label="Your name" error={errors.full_name}>
            <input autoComplete="name" autoFocus value={name} onChange={(e) => setName(e.target.value)} maxLength={80} className="field" />
          </Field>
          <button type="submit" disabled={busy} className="btn btn-primary w-full">
            {busy && <Spinner />} Create my account
          </button>
        </form>
      )}

      {/* One bot check for every send, kept mounted: it re-arms itself after
          each send, so "Resend code" gets a fresh token. */}
      {human.widget}
    </div>
  );
}

export function RegisterForm() {
  const next = safeNext(useSearchParams().get("next"));
  return (
    <div className="flex flex-col gap-4">
      <PhoneAuthForm mode="register" />
      <SwitchAccount to="login" next={next} />
    </div>
  );
}

/** Phone sign-in inside another flow (e.g. the review sheet): no page change. */
export function PhoneSignIn({ onSignedIn }: { onSignedIn: () => void }) {
  return <PhoneAuthForm mode="login" onSignedIn={onSignedIn} />;
}

/**
 * Sign in with a mobile number. People who signed up with email or Google
 * before can still use those ("Sign in with email or Google instead").
 */
export function LoginForm() {
  // Re-mounted when ?method changes, so "sign in with email" links work from
  // this same page too.
  const method = useSearchParams().get("method") ?? "";
  return <LoginChooser key={method} byEmailFirst={method === "email"} />;
}

function LoginChooser({ byEmailFirst }: { byEmailFirst: boolean }) {
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const failed = params.get("error");
  const [byEmail, setByEmail] = useState(byEmailFirst);
  return (
    <div className="flex flex-col gap-4">
      {failed && <Alert>That sign-in link didn’t work. Please try again.</Alert>}
      {byEmail ? <EmailLoginForm /> : <PhoneAuthForm mode="login" />}
      <button type="button" onClick={() => setByEmail((v) => !v)} className="text-center text-[14px] font-semibold text-accent-ink hover:underline">
        {byEmail ? "Sign in with your mobile number instead" : "Signed up with email or Google? Sign in that way"}
      </button>
      <SwitchAccount to="register" next={next} />
    </div>
  );
}

export function ForgotForm() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const human = useTurnstile();

  if (sent) {
    return <Alert tone="success">If an account exists for that email, a reset link is on its way. Check your inbox.</Alert>;
  }
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        const r = await sendPasswordReset(email, await human.take());
        setBusy(false);
        if (!r.ok) {
          setError(r.error);
          revealFirstError();
          return;
        }
        // Same response whether or not the email exists.
        setSent(true);
      }}
    >
      {error && <Alert>{error}</Alert>}
      <Field label="Email">
        <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="field" />
      </Field>
      {human.widget}
      <button type="submit" disabled={busy || !human.ready} className="btn btn-primary w-full">{busy && <Spinner />} Send reset link</button>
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
