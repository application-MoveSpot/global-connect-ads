import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/** Expose les frais poseur actifs (lecture seule, réservé aux utilisateurs connectés). */
export const getInstallerFeeConfig = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    const { getInstallerFees } = await import("@/lib/campaigns/installer-fees.server");
    return getInstallerFees();
  });
