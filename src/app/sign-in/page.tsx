"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { ConvexOwnerProvider } from "@/components/providers/convex-owner";
import { Wordmark } from "@/components/site/logo";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { authClient } from "@/lib/auth-client";

const FAILED = "Something went wrong. Please try again.";

export default function SignInPage() {
  return (
    <ConvexOwnerProvider>
      <div className="flex min-h-dvh flex-col items-center justify-center gap-8 bg-sky p-4">
        <Link href="/"><Wordmark className="[&_span]:text-night-sky" /></Link>
        <SignInForm />
      </div>
    </ConvexOwnerProvider>
  );
}

/** Emails a link to set a password: for a first visit, a forgotten password or an unverified email. */
async function sendPasswordLink(email: string): Promise<string | null> {
  // Makes the account if there isn't one. Nobody learns this password: the link replaces it.
  const password = Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16).padStart(2, "0")).join("");
  const created = await authClient.signUp.email({ email, password, name: email });
  if (created.error) return created.error.message ?? FAILED;
  const sent = await authClient.requestPasswordReset({ email, redirectTo: "/reset-password" });
  return sent.error ? (sent.error.message ?? FAILED) : null;
}

function SignInForm() {
  const [mode, setMode] = useState<"sign-in" | "link">("sign-in");
  const [error, setError] = useState<string | null>(null);
  const [checkEmail, setCheckEmail] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(form: FormData) {
    const email = String(form.get("email") ?? "").trim();
    if (mode === "sign-in") {
      const { error } = await authClient.signIn.email({ email, password: String(form.get("password") ?? "") });
      if (!error) {
        // Full navigation so the session cookie is on the next request (soft
        // client navigations can race the Set-Cookie and bounce back here).
        window.location.assign("/dashboard");
        return;
      }
      if (error.code !== "EMAIL_NOT_VERIFIED") {
        setError(error.message ?? FAILED);
        setPending(false);
        return;
      }
    }
    const failed = await sendPasswordLink(email);
    if (failed) setError(failed);
    else setCheckEmail(email);
    setPending(false);
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setError(null);
    setPending(true);
    try {
      await submit(form);
    } catch {
      setError(FAILED);
      setPending(false);
    }
  }

  if (checkEmail) {
    return (
      <div role="status" className="w-full max-w-sm space-y-4 rounded-[2rem] bg-white p-7">
        <h1 className="text-3xl">Check your email</h1>
        <p className="text-sm text-muted">
          If {checkEmail} is an owner email, we&apos;ve sent it a link to set your password. The link works for one hour.
        </p>
        <Button className="w-full" onClick={() => { setCheckEmail(null); setMode("sign-in"); }}>Back to sign in</Button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="w-full max-w-sm space-y-4 rounded-[2rem] bg-white p-7">
      <div>
        <h1 className="text-3xl">{mode === "sign-in" ? "Sign in" : "Set your password"}</h1>
        <p className="mt-1 text-sm text-muted">
          {mode === "sign-in" ? "The dashboard is only for owner emails." : "We'll email you a link to set it."}
        </p>
      </div>
      <Field label="Email" htmlFor="email">
        <Input id="email" name="email" type="email" autoComplete="email" required />
      </Field>
      {mode === "sign-in" && (
        <Field label="Password" htmlFor="password">
          <Input id="password" name="password" type="password" autoComplete="current-password" required />
        </Field>
      )}
      {error && <p role="alert" className="text-sm text-ember">{error}</p>}
      <Button type="submit" className="w-full" disabled={pending}>
        {pending && <Loader2 className="animate-spin" />}
        {mode === "sign-in" ? "Sign in" : "Email me a link"}
      </Button>
      <button
        type="button"
        onClick={() => { setMode(mode === "sign-in" ? "link" : "sign-in"); setError(null); }}
        className="w-full text-center text-sm text-muted hover:text-harbour"
      >
        {mode === "sign-in" ? "First time, or forgot your password?" : "Back to sign in"}
      </button>
    </form>
  );
}
