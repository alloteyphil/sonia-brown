"use client";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { authClient } from "@/lib/auth-client";

/** Opened from the emailed link, which adds ?token=… (or ?error=… once it has expired). */
export function ResetForm({ token }: { token?: string }) {
  const [state, setState] = useState<"form" | "expired" | "done">(token ? "form" : "expired");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  // Keep the token out of the address bar and history (analytics.tsx keeps it out of reports).
  useEffect(() => window.history.replaceState(null, "", "/reset-password"), []);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const newPassword = String(new FormData(e.currentTarget).get("password") ?? "");
    setError(null);
    setPending(true);
    try {
      const { error } = await authClient.resetPassword({ newPassword, token });
      if (!error) setState("done");
      else if (error.code === "INVALID_TOKEN") setState("expired");
      else setError(error.message ?? "Something went wrong. Please try again.");
    } catch {
      setError("Something went wrong. Please try again.");
    }
    setPending(false);
  }

  if (state !== "form") {
    return (
      <div role="status" className="w-full max-w-sm space-y-4 rounded-[2rem] bg-white p-7">
        <h1 className="text-3xl">{state === "done" ? "Password set" : "This link has expired"}</h1>
        <p className="text-sm text-muted">
          {state === "done" ? "You can sign in with it now." : "Links work once, for one hour. Ask for a new one from the sign-in page."}
        </p>
        <Button asChild className="w-full"><Link href="/sign-in">Go to sign in</Link></Button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="w-full max-w-sm space-y-4 rounded-[2rem] bg-white p-7">
      <h1 className="text-3xl">Set your password</h1>
      <Field label="New password" htmlFor="password" hint="At least 10 characters.">
        <Input id="password" name="password" type="password" minLength={10} maxLength={128} autoComplete="new-password" required />
      </Field>
      {error && <p role="alert" className="text-sm text-ember">{error}</p>}
      <Button type="submit" className="w-full" disabled={pending}>
        {pending && <Loader2 className="animate-spin" />}Save password
      </Button>
    </form>
  );
}
