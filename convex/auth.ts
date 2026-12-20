import { createClient, type GenericCtx } from "@convex-dev/better-auth";
import { convex } from "@convex-dev/better-auth/plugins";
import { requireRunMutationCtx } from "@convex-dev/better-auth/utils";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { betterAuth } from "better-auth/minimal";
import { components } from "./_generated/api";
import type { DataModel } from "./_generated/dataModel";
import authConfig from "./auth.config";
import { escapeHtml } from "./emailTemplates";
import { ownerEmails } from "./lib/auth";

/** Throws if the email can't be sent, so the sign-in page can say so. */
async function sendPasswordLink(to: string, url: string, isLocal: boolean) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    if (!isLocal) throw new Error("RESEND_API_KEY isn't set");
    // Local development only: the link goes to the Convex logs instead.
    console.log(`[email skipped: no RESEND_API_KEY] Set password for ${to}: ${url}`);
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM ?? "Sonia Brown <bookings@soniabrown.com>",
      to,
      subject: "Set your Sonia Brown dashboard password",
      html:
        `<p>Use this link to set your password for the Sonia Brown dashboard. It works once, for the next hour.</p>` +
        `<p><a href="${escapeHtml(url)}">Set my password</a></p>` +
        `<p>If you didn't ask for this, ignore this email and nothing will change.</p>`,
    }),
  });
  if (!res.ok) throw new Error(`Resend error ${res.status}: ${await res.text()}`);
}

export const authComponent = createClient<DataModel>(components.betterAuth);

/**
 * Only OWNER_EMAILS can have an account, and an account only works once its
 * password has been set through a link sent to that address. So registering an
 * owner's email first gets a stranger nothing: the link replaces their password.
 */
export const createAuth = (ctx: GenericCtx<DataModel>) => {
  const siteUrl = process.env.SITE_URL!;
  const isLocal = siteUrl.startsWith("http://localhost");
  const localOrigins = isLocal
    ? [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://192.168.*.*:3000",
        "http://10.*.*.*:3000",
      ]
    : [];
  // Better Auth swallows errors from its email callbacks. This instance serves one
  // request, so keep the failure here and report it from the `after` hook.
  let emailFailed = false;

  return betterAuth({
    baseURL: siteUrl,
    // Allow phone testing on the same Wi‑Fi only for the local dev deployment.
    // Production trusts only SITE_URL.
    trustedOrigins: [siteUrl, ...localOrigins],
    database: authComponent.adapter(ctx),
    // Convex doesn't keep memory between requests, so the counts live in the database.
    rateLimit: { enabled: true, storage: "database" },
    advanced: { ipAddress: { ipAddressHeaders: ["x-vercel-forwarded-for", "x-forwarded-for"] } },
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      minPasswordLength: 10,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }) => {
        if (!ownerEmails().includes(user.email.toLowerCase())) return;
        try {
          await sendPasswordLink(user.email, url, isLocal);
        } catch (e) {
          console.error("Couldn't send the password link:", e);
          emailFailed = true;
        }
      },
      // Using the link proves they can read this inbox, so it verifies the email too.
      onPasswordReset: async ({ user }) => {
        await requireRunMutationCtx(ctx).runMutation(components.betterAuth.adapter.updateOne, {
          input: { model: "user", where: [{ field: "_id", value: user.id }], update: { emailVerified: true } },
        });
      },
    },
    emailVerification: { sendOnSignUp: false, sendOnSignIn: false },
    databaseHooks: {
      user: {
        create: {
          // With email verification on, Better Auth answers a 403 here exactly like a
          // successful sign-up, so this doesn't reveal which emails are owners.
          before: async (user) => {
            if (!ownerEmails().includes(user.email.toLowerCase())) throw new APIError("FORBIDDEN");
          },
        },
      },
    },
    hooks: {
      after: createAuthMiddleware(async () => {
        if (emailFailed) {
          throw new APIError("BAD_GATEWAY", { message: "We couldn't send the email. Please try again in a few minutes." });
        }
      }),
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
