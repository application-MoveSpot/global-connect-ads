import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const registerOwnerReferral = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({ referralCode: z.string().min(1).max(20) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const code = data.referralCode.trim().toUpperCase();

    // Lookup referrer — server-side guard: exclude calling user (self-referral prevention)
    const { data: referrer } = await (supabaseAdmin as any)
      .from("owner_profiles")
      .select("user_id")
      .eq("referral_code", code)
      .neq("user_id", context.userId)
      .maybeSingle();

    if (!referrer) return { ok: false as const };

    // Double-check: referrer must differ from referee
    const referrerId = (referrer as { user_id: string }).user_id;
    if (referrerId === context.userId) return { ok: false as const };

    const { error } = await (supabaseAdmin as any).from("referrals").insert({
      referrer_id: referrerId,
      referee_id: context.userId,
      status: "pending",
    });

    if (error) {
      // Unique constraint = already referred, not an error
      if ((error as { code?: string }).code === "23505") return { ok: true as const };
      throw new Error((error as { message: string }).message);
    }

    return { ok: true as const };
  });
