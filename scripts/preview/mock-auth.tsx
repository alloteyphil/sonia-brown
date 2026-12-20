"use client";
import type { ReactNode } from "react";
export const ConvexBetterAuthProvider = ({ children }: { children: ReactNode }) => <>{children}</>;
export const convexClient = () => ({ id: "convex" });
export const createAuthClient = () => ({
  signIn: { email: async () => ({ error: null as { code?: string; message?: string } | null }) },
  signUp: { email: async () => ({ error: null as { code?: string; message?: string } | null }) },
  requestPasswordReset: async () => ({ error: null as { code?: string; message?: string } | null }),
  resetPassword: async () => ({ error: null as { code?: string; message?: string } | null }),
  signOut: async () => {},
  useSession: () => ({ data: { user: { email: "sonia@example.com" } }, isPending: false }),
});
