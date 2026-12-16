import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// Résolu une fois l'inscrit connecté (étape « profil ») : aucune recherche anonyme.
export const resolveAdvertiserInviteCode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) => z.object({ code: z.string().min(1).max(12) }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: profile } = await (supabaseAdmin as any)
      .from("advertiser_profiles")
      .select("id, user_id, full_name, company")
      .eq("referral_code", data.code.trim().toUpperCase())
      .maybeSingle();

    if (!profile) return { ok: false as const };
    // Server-side self-referral prevention
    if ((profile.user_id as string) === context.userId) return { ok: false as const };
    const displayName: string =
      (profile.company as string | null) ?? (profile.full_name as string) ?? "un annonceur";
    return { ok: true as const, advertiserId: profile.id as string, name: displayName };
  });

export const getMyReferralStats = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) => z.object({}).parse(input ?? {}))
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: myProfile } = await (supabase as any)
      .from("advertiser_profiles")
      .select("id, referral_code")
      .eq("user_id", userId)
      .maybeSingle();

    if (!myProfile) return { ok: false as const };

    const { data: rewards } = await (supabaseAdmin as any)
      .from("advertiser_referral_rewards")
      .select("id, status, credited_at, created_at")
      .eq("referrer_id", myProfile.id)
      .order("created_at", { ascending: false });

    return {
      ok: true as const,
      referralCode: myProfile.referral_code as string,
      rewards: (rewards ?? []) as Array<{
        id: string;
        status: "pending" | "credited";
        credited_at: string | null;
        created_at: string;
      }>,
    };
  });
