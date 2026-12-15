import { createMiddleware } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./types";

type AuthContext = {
  supabase: SupabaseClient<Database>;
  userId: string;
  claims: Record<string, unknown>;
};

/**
 * Middleware to enforce admin role + aal2 MFA for admin server functions.
 * Must follow requireSupabaseAuth in the middleware chain.
 * Rejects with 403 when the user is not admin or when the session assurance
 * level is below aal2.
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

    const { data: isAdmin } = await ctx.supabase.rpc("check_is_admin" as never);
    if (!isAdmin) {
      throw new Response(
        JSON.stringify({ error: "forbidden", message: "Admin role required." }),
        { status: 403, headers: { "Content-Type": "application/json" } },
      );
    }

    return next({});
  },
);
