import type { Metadata } from "next";
import Link from "next/link";
import { ConvexOwnerProvider } from "@/components/providers/convex-owner";
import { Wordmark } from "@/components/site/logo";
import { ResetForm } from "./reset-form";

export const metadata: Metadata = { title: "Set your password", robots: { index: false } };

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string | string[] }> }) {
  const { token } = await searchParams;
  return (
    <ConvexOwnerProvider>
      <div className="flex min-h-dvh flex-col items-center justify-center gap-8 bg-sky p-4">
        <Link href="/"><Wordmark className="[&_span]:text-night-sky" /></Link>
        <ResetForm token={typeof token === "string" ? token : undefined} />
      </div>
    </ConvexOwnerProvider>
  );
}
