import type { SupabaseClient } from "@supabase/supabase-js";

/** Re-check stored campaign links before any wallet credit or settlement. */
export async function assertBankTransferCampaignOwner(
  client: SupabaseClient,
  campaignRequestId: string,
  userId: string,
): Promise<void> {
  const { data, error } = await client
    .from("campaign_requests")
    .select("id")
    .eq("id", campaignRequestId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error || !data) {
    throw new Error("Campagne introuvable ou accès non autorisé.");
  }
}