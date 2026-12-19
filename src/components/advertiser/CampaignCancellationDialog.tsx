import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { AlertTriangle, CheckCircle, CreditCard } from "lucide-react";
import { useCampaignCancellation } from "@/hooks/useCampaignCancellation";

interface Campaign {
  id: string;
  start_date: string | null;
  spot_price: number | null;
  installer_total_cost_cents: number | null;
  status: string;
  spot_name: string;
}

interface Props {
  campaign: Campaign;
  open: boolean;
  onClose: () => void;
  onDone: () => void;
}

export function CampaignCancellationDialog({ campaign, open, onClose, onDone }: Props) {
  const { previewCancellation, requestCancellation, startPenaltyPayment, loading } =
    useCampaignCancellation();
  const [reason, setReason] = useState("");
  const [pendingPaymentCents, setPendingPaymentCents] = useState<number | null>(null);

  const preview = previewCancellation(campaign);
  const penaltyEuros = (preview.penaltyCents / 100).toFixed(2);
  const amortizationLeft = Math.max(0, preview.amortizationDays - preview.daysElapsed);

  async function handleConfirm() {
    const result = await requestCancellation(campaign, reason);
    if (result.requires_payment) {
      setPendingPaymentCents(result.penalty_cents);
    } else {
      onDone();
    }
  }

  async function handlePayPenalty() {
    if (pendingPaymentCents == null) return;
    await startPenaltyPayment(campaign.id, pendingPaymentCents);
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="h-5 w-5" />
            Résilier la campagne
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <p className="text-sm text-muted-foreground">
            Campagne : <strong className="text-foreground">{campaign.spot_name}</strong>
          </p>

          {/* Penalty info */}
          {preview.fullyAmortized ? (
            <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/30 p-4 flex items-start gap-3">
              <CheckCircle className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
              <div className="text-sm text-emerald-800 dark:text-emerald-300">
                <p className="font-semibold">Résiliation sans pénalité</p>
                <p className="mt-0.5 text-xs opacity-80">
                  La campagne a duré {preview.daysElapsed} jours — le coût d'installation est
                  entièrement amorti.
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-lg bg-destructive/10 border border-destructive/30 p-4 space-y-2">
              <p className="text-sm font-semibold text-destructive flex items-center gap-2">
                <AlertTriangle className="h-4 w-4" />
                Pénalité de résiliation anticipée
              </p>
              <div className="text-sm space-y-1">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Jours effectués</span>
                  <span className="font-medium">{preview.daysElapsed} j</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Jours restants avant amortissement</span>
                  <span className="font-medium">{amortizationLeft} j</span>
                </div>
                <div className="flex justify-between border-t border-destructive/20 pt-1 mt-1">
                  <span className="font-semibold text-destructive">Pénalité due</span>
                  <span className="font-bold text-destructive text-base">{penaltyEuros} €</span>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                Cette pénalité couvre le coût d'installation du vinyle avancé par MoveSpot. Elle
                diminue chaque jour de campagne effectué.
              </p>
            </div>
          )}

          {/* Reason */}
          <div className="space-y-1.5">
            <label htmlFor="cancellation-reason" className="text-sm font-medium">
              Motif de résiliation
            </label>
            <Textarea
              id="cancellation-reason"
              placeholder="Expliquez brièvement la raison de la résiliation…"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              className="resize-none"
            />
          </div>
        </div>

        {pendingPaymentCents != null ? (
          <DialogFooter className="gap-2 flex-col sm:flex-row">
            <div className="text-xs text-muted-foreground flex-1">
              Résiliation enregistrée. Réglez la pénalité pour finaliser.
            </div>
            <Button variant="outline" onClick={onClose} disabled={loading}>
              Plus tard
            </Button>
            <Button
              onClick={handlePayPenalty}
              disabled={loading}
              className="bg-orange-500 hover:bg-orange-600 text-white gap-2"
            >
              <CreditCard className="h-4 w-4" />
              {loading ? "Redirection…" : `Payer ${(pendingPaymentCents / 100).toFixed(2)} €`}
            </Button>
          </DialogFooter>
        ) : (
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={onClose} disabled={loading}>
              Annuler
            </Button>
            <Button
              variant="destructive"
              onClick={handleConfirm}
              disabled={loading || reason.trim().length < 10}
            >
              {loading
                ? "En cours…"
                : preview.fullyAmortized
                  ? "Résilier sans pénalité"
                  : `Résilier (${penaltyEuros} €)`}
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
