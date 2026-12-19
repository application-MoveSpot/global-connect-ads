import { useState } from "react";
import { Loader2, CheckCircle2, RotateCcw, Download, ExternalLink } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  useAdvertiserCreativeMissions,
  useValidateCreativeMission,
} from "@/hooks/useCreativeMissions";
import {
  CREATIVE_STATUS_LABELS,
  CREATIVE_STATUS_COLORS,
  CREATIVE_SERVICE_LABELS,
  type CreativeMission,
} from "@/lib/missions/types";

type Props = { userId: string };

export function AdvertiserCreativeMissions({ userId }: Props) {
  const { data: missions = [], isLoading } = useAdvertiserCreativeMissions(userId);

  const pending = missions.filter((m) =>
    ["accepted", "in_progress", "delivered", "revision_requested"].includes(m.status),
  );
  const done = missions.filter((m) => ["validated", "paid"].includes(m.status));

  if (isLoading)
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground py-4">
        <Loader2 className="h-4 w-4 animate-spin" />
        Chargement des commandes créatives…
      </div>
    );

  if (missions.length === 0) return null;

  return (
    <section className="mt-10">
      <h2 className="font-display text-2xl font-bold mb-4">Commandes créatives</h2>
      <div className="space-y-3">
        {pending.map((m) => (
          <CreativeMissionCard key={m.id} mission={m} />
        ))}
        {done.map((m) => (
          <CreativeMissionCard key={m.id} mission={m} />
        ))}
      </div>
    </section>
  );
}

function CreativeMissionCard({ mission }: { mission: CreativeMission }) {
  const [revisionOpen, setRevisionOpen] = useState(false);
  const [revisionNote, setRevisionNote] = useState("");
  const [signedUrls, setSignedUrls] = useState<string[]>([]);
  const [urlsLoaded, setUrlsLoaded] = useState(false);
  const validateMutation = useValidateCreativeMission();

  const statusLabel = CREATIVE_STATUS_LABELS[mission.status];
  const statusColor = CREATIVE_STATUS_COLORS[mission.status];
  const serviceLabel = CREATIVE_SERVICE_LABELS[mission.service_type];

  const loadUrls = async () => {
    if (urlsLoaded || mission.deliverable_urls.length === 0) return;
    const urls = await Promise.all(
      mission.deliverable_urls.map(async (path) => {
        const { data } = await supabase.storage
          .from("campaign-creatives")
          .createSignedUrl(path, 3600);
        return data?.signedUrl ?? "";
      }),
    );
    setSignedUrls(urls.filter(Boolean));
    setUrlsLoaded(true);
  };

  const handleValidate = async () => {
    try {
      await validateMutation.mutateAsync({ missionId: mission.id });
      toast.success("Livraison validée ! Le paiement prestataire est en cours de traitement.");
    } catch {
      toast.error("Erreur lors de la validation.");
    }
  };

  const handleRevision = async () => {
    if (!revisionNote.trim()) {
      toast.error("Précisez votre demande de révision.");
      return;
    }
    try {
      await validateMutation.mutateAsync({
        missionId: mission.id,
        requestRevision: true,
        revisionNote: revisionNote.trim(),
      });
      toast.success("Demande de révision envoyée au prestataire.");
      setRevisionOpen(false);
      setRevisionNote("");
    } catch {
      toast.error("Erreur lors de la demande de révision.");
    }
  };

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="flex items-start gap-3 justify-between mb-3">
        <div>
          <div className="font-semibold text-sm">{serviceLabel}</div>
          <div className="text-xs text-muted-foreground font-mono mt-0.5">
            mission {mission.id.slice(0, 8)}
          </div>
          {mission.amount_cents > 0 && (
            <div className="text-xs text-muted-foreground mt-0.5">
              Montant : {(mission.amount_cents / 100).toFixed(2)} €
            </div>
          )}
        </div>
        <span className={`shrink-0 px-2.5 py-1 rounded-full text-xs font-semibold ${statusColor}`}>
          {statusLabel}
        </span>
      </div>

      {/* Livrables disponibles */}
      {mission.status === "delivered" && mission.deliverable_urls.length > 0 && (
        <div className="border-t border-border pt-3 mt-1 space-y-3">
          <p className="text-sm font-medium">Fichiers livrés ({mission.deliverable_urls.length})</p>
          {mission.deliverable_notes && (
            <p className="text-xs text-muted-foreground italic">« {mission.deliverable_notes} »</p>
          )}

          {!urlsLoaded ? (
            <button
              type="button"
              onClick={loadUrls}
              className="flex items-center gap-2 text-sm text-primary hover:underline"
            >
              <Download className="h-4 w-4" />
              Afficher les liens de téléchargement
            </button>
          ) : (
            <ul className="space-y-1.5">
              {signedUrls.map((url, i) => {
                const filename =
                  mission.deliverable_urls[i]?.split("/").pop() ?? `Fichier ${i + 1}`;
                return (
                  <li key={i}>
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs text-primary hover:underline"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      {filename}
                    </a>
                  </li>
                );
              })}
            </ul>
          )}

          {/* CTA validation / révision */}
          {!revisionOpen && (
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                onClick={handleValidate}
                disabled={validateMutation.isPending}
                className="flex items-center gap-2 rounded-lg bg-green-600 hover:bg-green-700 text-white px-4 py-2 text-sm font-semibold transition disabled:opacity-60"
              >
                {validateMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                Valider la livraison
              </button>
              <button
                onClick={() => setRevisionOpen(true)}
                className="flex items-center gap-2 rounded-lg border border-amber-500/50 bg-amber-500/10 text-amber-700 dark:text-amber-300 px-4 py-2 text-sm font-semibold hover:bg-amber-500/20 transition"
              >
                <RotateCcw className="h-4 w-4" />
                Demander une révision
              </button>
            </div>
          )}

          {revisionOpen && (
            <div className="space-y-2">
              <label htmlFor={`review-note-${mission.id}`} className="text-sm font-medium">
                Note de révision
              </label>
              <textarea
                id={`review-note-${mission.id}`}
                value={revisionNote}
                onChange={(e) => setRevisionNote(e.target.value)}
                rows={3}
                maxLength={600}
                placeholder="Ex. Pouvez-vous modifier les couleurs pour correspondre à notre charte…"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-ring"
              />
              <div className="flex gap-2">
                <button
                  onClick={handleRevision}
                  disabled={validateMutation.isPending}
                  className="rounded-lg bg-amber-500 hover:bg-amber-600 text-white px-4 py-2 text-sm font-semibold transition disabled:opacity-60"
                >
                  Envoyer la révision
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRevisionOpen(false);
                    setRevisionNote("");
                  }}
                  className="rounded-lg border border-border px-4 py-2 text-sm hover:bg-secondary"
                >
                  Annuler
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Révision demandée */}
      {mission.status === "revision_requested" && mission.revision_note && (
        <div className="border-t border-border pt-3 mt-1">
          <div className="rounded-lg bg-amber-500/10 border border-amber-500/30 p-3 text-xs">
            <p className="font-semibold text-amber-700 dark:text-amber-300">Révision demandée</p>
            <p className="mt-0.5 text-muted-foreground">« {mission.revision_note} »</p>
          </div>
        </div>
      )}
    </div>
  );
}
