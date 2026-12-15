import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { requireAdminMFA } from "@/integrations/supabase/admin-auth-middleware";

const Input = z.object({ campaignRequestId: z.string().uuid() });

/** Vire le forfait POSE au poseur via Stripe Connect. Admin uniquement. */
export const transferToPoseInstaller = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth, requireAdminMFA])
  .inputValidator((d: unknown) => Input.parse(d))
  .handler(async ({ data }) => {
    const { payInstallerFee } = await import("@/lib/campaigns/installer-payout.server");
    return payInstallerFee(data.campaignRequestId, "pose");
  });

/** Vire le forfait DÉPOSE au poseur via Stripe Connect. Admin uniquement. */
export const transferToDeposeInstaller = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth, requireAdminMFA])
  .inputValidator((d: unknown) => Input.parse(d))
  .handler(async ({ data }) => {
    const { payInstallerFee } = await import("@/lib/campaigns/installer-payout.server");
    return payInstallerFee(data.campaignRequestId, "depose");
  });
