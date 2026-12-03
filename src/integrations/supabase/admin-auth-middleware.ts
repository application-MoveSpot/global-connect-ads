import { createMiddleware } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./types";

type AuthContext = {
  supabase: SupabaseClient<Database>;
  userId: string;
  claims: Record<string, unknown>;
};

/**
 * Middleware to enforce aal2 MFA for admin server functions.
 * Must follow requireSupabaseAuth in the middleware chain.
 * Always rejects with 403 when the session assurance level is below aal2,
 * regardless of whether the admin has enrolled a TOTP factor.
 */
export const requireAdminMFA = createMiddleware({ type: "function" }).server(
  async ({ next, context }) => {
    const ctx = context as AuthContext;

    if ((ctx.claims as { aal?: string }).aal !== "aal2") {
      throw new Response(
        JSON.stringify({
          error: "mfa_required",
          message: "Admin access requires MFA verification (aal2). Please complete the MFA challenge.",
        }),
        { status: 403, headers: { "Content-Type": "application/json" } },
      );
    }

    return next({});
  },
);
