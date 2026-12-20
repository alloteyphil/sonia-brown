import { createClient, type GenericCtx } from "@convex-dev/better-auth";
import { convex } from "@convex-dev/better-auth/plugins";
import { betterAuth } from "better-auth/minimal";
import { components } from "./_generated/api";
import type { DataModel } from "./_generated/dataModel";
import authConfig from "./auth.config";
import { escapeHtml } from "./emailTemplates";

/** Without a Resend key the link goes to the Convex logs, which only the project's team can read. */
async function sendVerificationEmail(to: string, url: string) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.log(`[email skipped: no RESEND_API_KEY] Verify ${to}: ${url}`);
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM ?? "Sonia Brown <bookings@soniabrown.com>",
      to,
      subject: "Verify your email for Sonia Brown",
      html:
        `<p>Someone created a Sonia Brown dashboard account with this email address.</p>` +
        `<p><strong>Only continue if that was you.</strong> Verifying an account you didn't create gives the person who did access to it.</p>` +
        `<p><a href="${escapeHtml(url)}">Yes, verify my email</a></p>`,
    }),
  });
  if (!res.ok) console.error(`Resend error ${res.status}: ${await res.text()}`);
}

export const authComponent = createClient<DataModel>(components.betterAuth);

export const createAuth = (ctx: GenericCtx<DataModel>) => {
  const siteUrl = process.env.SITE_URL!;
  const localOrigins = siteUrl.startsWith("http://localhost")
    ? [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://192.168.*.*:3000",
        "http://10.*.*.*:3000",
      ]
    : [];

  return betterAuth({
    baseURL: siteUrl,
    // Allow phone testing on the same Wi‑Fi only for the local dev deployment.
    // Production trusts only SITE_URL.
    trustedOrigins: [siteUrl, ...localOrigins],
    database: authComponent.adapter(ctx),
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      minPasswordLength: 10,
    },
    emailVerification: {
      sendOnSignUp: true,
      // Also covers accounts made before verification was required.
      sendOnSignIn: true,
      sendVerificationEmail: ({ user, url }) => sendVerificationEmail(user.email, url),
    },
    plugins: [
      convex({
        authConfig,
        jwt: {
          definePayload: ({ user }) => ({ name: user.name, email: user.email, email_verified: user.emailVerified }),
        },
      }),
    ],
  });
};
