import { useState } from "react";
import {
  computeEarlyTerminationPenaltyCents,
  computeAmortizationDays,
} from "@/lib/payments/setup-fee";
import { createPenaltyCheckout, cancelCampaignServer } from "@/lib/payments/payments.functions";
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
  creative_cost_cents?: number | null;
  creative_ownership?: string | null;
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
    const costs = {
      installer: campaign.installer_total_cost_cents,
      creative: campaign.creative_ownership === "movespot" ? campaign.creative_cost_cents : null,
    };
    const penaltyCents = computeEarlyTerminationPenaltyCents(costs, dailyRateCents, daysElapsed);
    const amortizationDays = computeAmortizationDays(costs, dailyRateCents);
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
      const result = await cancelCampaignServer({ data: { campaignId: campaign.id, reason } });

      if ("error" in result) {
        toast.error(result.error);
        throw new Error(result.error);
      }

      if (!result.requiresPayment) {
        toast.success("Campagne résiliée sans pénalité.");
      } else {
        toast.warning(
          `Résiliation enregistrée. Une pénalité de ${(result.penaltyCents / 100).toFixed(2)} € est due.`,
        );
      }

      return {
        penalty_cents: result.penaltyCents,
        requires_payment: result.requiresPayment,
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
