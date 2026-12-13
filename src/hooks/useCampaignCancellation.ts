import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  computeEarlyTerminationPenaltyCents,
  computeAmortizationDays,
} from "@/lib/payments/setup-fee";
import { createPenaltyCheckout } from "@/lib/payments/payments.functions";
import { toast } from "sonner";

interface CancellationPreview {
  daysElapsed: number;
  amortizationDays: number;
  penaltyCents: number;
  fullyAmortized: boolean;
}

interface CampaignRow {
  id: string;
  start_date: string | null;
  spot_price: number | null;
  installer_total_cost_cents: number | null;
  status: string;
}

export function useCampaignCancellation() {
  const [loading, setLoading] = useState(false);

  function previewCancellation(campaign: CampaignRow): CancellationPreview {
    const dailyRateCents = Math.round((campaign.spot_price ?? 0) * 100);
    const startDate = campaign.start_date ? new Date(campaign.start_date) : new Date();
    const daysElapsed = Math.floor(
      (Date.now() - startDate.getTime()) / (1000 * 60 * 60 * 24),
    );
    const penaltyCents = computeEarlyTerminationPenaltyCents(
      campaign.installer_total_cost_cents,
      dailyRateCents,
      daysElapsed,
    );
    const amortizationDays = computeAmortizationDays(
      campaign.installer_total_cost_cents,
      dailyRateCents,
    );
    return {
      daysElapsed,
      amortizationDays,
      penaltyCents,
      fullyAmortized: penaltyCents === 0,
    };
  }

  async function requestCancellation(
    campaign: CampaignRow,
    reason: string,
  ): Promise<{ penalty_cents: number; requires_payment: boolean }> {
    setLoading(true);
    try {
      const preview = previewCancellation(campaign);

      const { error } = await supabase
        .from("campaign_requests")
        .update({
          status: preview.fullyAmortized ? "cancelled" : "cancellation_pending",
          cancelled_at: new Date().toISOString(),
          cancellation_reason: reason,
          early_termination_penalty_cents: preview.penaltyCents,
          penalty_payment_status: preview.fullyAmortized ? "none" : "pending",
        })
        .eq("id", campaign.id);

      if (error) throw error;

      if (preview.fullyAmortized) {
        toast.success("Campagne résiliée sans pénalité.");
      } else {
        toast.warning(
          `Résiliation enregistrée. Une pénalité de ${(preview.penaltyCents / 100).toFixed(2)} € est due.`,
        );
      }

      return {
        penalty_cents: preview.penaltyCents,
        requires_payment: !preview.fullyAmortized,
      };
    } finally {
      setLoading(false);
    }
  }

  async function startPenaltyPayment(
    campaignId: string,
    penaltyCents: number,
  ): Promise<void> {
    setLoading(true);
    try {
      const returnUrl = `${window.location.origin}/annonceur`;
      const result = await createPenaltyCheckout({ data: { campaignId, penaltyCents, returnUrl } });
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      window.location.href = result.url;
    } finally {
      setLoading(false);
    }
  }

  return { previewCancellation, requestCancellation, startPenaltyPayment, loading };
}
