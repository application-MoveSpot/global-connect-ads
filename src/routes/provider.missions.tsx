/**
 * /provider/missions — Espace missions du poseur certifié
 *
 * Deux onglets :
 *  - "Missions disponibles" : missions dispatched où le poseur a été invité
 *  - "Mes missions" : missions assignées / en cours / terminées
 */

import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  Calendar,
  MapPin,
  Clock,
  ChevronRight,
  Bell,
  Loader2,
  Tag,
  Images,
  ExternalLink,
  Palette,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { getOrRefreshSession } from "@/integrations/supabase/session";
import { LogoLink } from "@/components/app/LogoLink";
import { RouteError } from "@/components/app/RouteError";
import { PoseImpossibleModal } from "@/components/provider/PoseImpossibleModal";
import { ValidateInstallationModal } from "@/components/provider/ValidateInstallationModal";
import { ProviderVinylIncidents } from "@/components/provider/ProviderVinylIncidents";
import {
  useMyMissions,
  useAvailableMissions,
  useAcceptMission,
  useMissionProofs,
} from "@/hooks/useMissions";
import {
  useMyCreativeMissions,
  useStartCreativeMission,
  useDeliverCreativeMission,
} from "@/hooks/useCreativeMissions";
import { DeliverCreativeModal } from "@/components/provider/DeliverCreativeModal";
import {
  MISSION_STATUS_LABELS,
  MISSION_STATUS_COLORS,
  MISSION_TYPE_LABELS,
  CREATIVE_STATUS_LABELS,
  CREATIVE_STATUS_COLORS,
  CREATIVE_SERVICE_LABELS,
  type InstallationMission,
  type CreativeMission,
} from "@/lib/missions/types";
import { toast } from "sonner";

export const Route = createFileRoute("/provider/missions")({
  head: () => ({
    meta: [{ title: "Mes missions — MoveSpot" }, { name: "robots", content: "noindex,nofollow" }],
  }),
  component: ProviderMissionsPage,
  errorComponent: ({ error }: { error: Error }) => <RouteError error={error} />,
});

type Tab = "available" | "mine" | "creative";

function ProviderMissionsPage() {
  const navigate = useNavigate();
  const [userId, setUserId] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>("available");
  const [impossibleModal, setImpossibleModal] = useState<{
    open: boolean;
    mission: InstallationMission | null;
  }>({ open: false, mission: null });

  useEffect(() => {
    getOrRefreshSession().then((session) => {
      if (!session) {
        navigate({ to: "/provider/connexion" });
        return;
      }
      setUserId(session.user.id);
      setAuthReady(true);
    });
  }, [navigate]);

  const { data: availableMissions = [], isLoading: availableLoading } = useAvailableMissions(
    userId ?? "",
  );
  const { data: myMissions = [], isLoading: myLoading, refetch } = useMyMissions(userId ?? "");
  const { data: creativeMissions = [], isLoading: creativeLoading } = useMyCreativeMissions(
    userId ?? "",
  );
  const acceptMutation = useAcceptMission();
  const startCreativeMutation = useStartCreativeMission();
  const [deliverModal, setDeliverModal] = useState<CreativeMission | null>(null);

  if (!authReady || !userId) {
    return (
      <div className="min-h-screen flex items-center justify-center text-muted-foreground text-sm">
        Chargement…
      </div>
    );
  }

  const activeMissions = myMissions.filter(
    (m) => !["validated", "cancelled", "failed_technical_impossible"].includes(m.status),
  );
  const closedMissions = myMissions.filter((m) =>
    ["validated", "cancelled", "failed_technical_impossible"].includes(m.status),
  );

  const handleAccept = async (mission: InstallationMission) => {
    try {
      await acceptMutation.mutateAsync({ missionId: mission.id, payeeUserId: userId });
      toast.success("Mission acceptée ! Elle apparaît maintenant dans vos missions actives.");
      setActiveTab("mine");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erreur inconnue";
      if (msg === "already_taken") {
        toast.error("Cette mission vient d'être prise par un autre poseur.");
      } else if (msg === "not_invited") {
        toast.error("Vous n'êtes plus invité à cette mission.");
      } else {
        toast.error("Impossible d'accepter la mission. Réessayez.");
      }
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-t-2 border-t-orange-400 border-b border-border backdrop-blur-sm light-band">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between gap-4">
          <LogoLink />
          <div className="flex items-center gap-3">
            <Link
              to="/provider"
              className="text-sm text-muted-foreground hover:text-foreground transition"
            >
              ← Tableau de bord
            </Link>
            <button
              onClick={async () => {
                await supabase.auth.signOut();
                navigate({ to: "/" });
              }}
              className="text-sm rounded-full border border-border px-4 py-2 hover:bg-secondary"
            >
              Déconnexion
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div>
          <h1 className="font-display text-3xl font-bold">Missions de pose</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Acceptez de nouvelles missions ou suivez vos missions en cours.
          </p>
        </div>

        {/* ── Incidents vinyle à confirmer ── */}
        <ProviderVinylIncidents />

        {/* ── Onglets ── */}
        <div className="flex gap-1 p-1 rounded-xl bg-muted w-fit">
          <button
            onClick={() => setActiveTab("available")}
            className={`relative flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === "available"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Bell className="h-4 w-4" />
            Disponibles
            {availableMissions.length > 0 && (
              <span className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-orange-500 text-[10px] font-bold text-white">
                {availableMissions.length}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab("mine")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === "mine"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Mes missions
            {activeMissions.length > 0 && (
              <span className="ml-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-muted-foreground/20 px-1.5 text-[10px] font-semibold">
                {activeMissions.length}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab("creative")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === "creative"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Palette className="h-4 w-4" />
            Missions créatives
            {creativeMissions.filter((m) =>
              ["accepted", "in_progress", "revision_requested"].includes(m.status),
            ).length > 0 && (
              <span className="ml-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-purple-500/20 text-purple-700 dark:text-purple-300 px-1.5 text-[10px] font-semibold">
                {
                  creativeMissions.filter((m) =>
                    ["accepted", "in_progress", "revision_requested"].includes(m.status),
                  ).length
                }
              </span>
            )}
          </button>
        </div>

        {/* ── Onglet : Missions disponibles ── */}
        {activeTab === "available" && (
          <section>
            {availableLoading && (
              <div className="text-center py-12 text-muted-foreground text-sm">Chargement…</div>
            )}
            {!availableLoading && availableMissions.length === 0 && (
              <div className="rounded-2xl border border-dashed border-border bg-card/30 p-10 text-center">
                <Bell className="h-10 w-10 mx-auto text-muted-foreground/50 mb-3" />
                <p className="font-semibold text-sm">Aucune mission disponible pour le moment</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Vous serez notifié dès qu'une mission vous sera proposée.
                </p>
              </div>
            )}
            {availableMissions.length > 0 && (
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  {availableMissions.length} mission{availableMissions.length > 1 ? "s" : ""} en
                  attente d'acceptation · Répondez rapidement, d'autres poseurs sont invités.
                </p>
                {availableMissions.map((m) => (
                  <AvailableMissionCard
                    key={m.id}
                    mission={m}
                    onAccept={handleAccept}
                    isAccepting={
                      acceptMutation.isPending && acceptMutation.variables?.missionId === m.id
                    }
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {/* ── Onglet : Mes missions ── */}
        {activeTab === "mine" && (
          <section className="space-y-8">
            {myLoading && (
              <div className="text-center py-12 text-muted-foreground text-sm">Chargement…</div>
            )}

            {!myLoading && myMissions.length === 0 && (
              <div className="rounded-2xl border border-dashed border-border bg-card/30 p-10 text-center text-sm text-muted-foreground">
                Aucune mission assignée. Consultez l'onglet "Disponibles" pour accepter vos
                premières missions.
              </div>
            )}

            {activeMissions.length > 0 && (
              <div>
                <h2 className="font-semibold text-sm uppercase tracking-widest text-muted-foreground mb-3">
                  Missions actives ({activeMissions.length})
                </h2>
                <div className="space-y-3">
                  {activeMissions.map((m) => (
                    <MissionCard
                      key={m.id}
                      mission={m}
                      onReportImpossible={(mission) => setImpossibleModal({ open: true, mission })}
                    />
                  ))}
                </div>
              </div>
            )}

            {closedMissions.length > 0 && (
              <div>
                <h2 className="font-semibold text-sm uppercase tracking-widest text-muted-foreground mb-3">
                  Historique ({closedMissions.length})
                </h2>
                <div className="space-y-3">
                  {closedMissions.map((m) => (
                    <MissionCard key={m.id} mission={m} onReportImpossible={null} />
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* ── Onglet : Missions créatives ── */}
        {activeTab === "creative" && (
          <section className="space-y-4">
            {creativeLoading && (
              <div className="text-center py-12 text-muted-foreground text-sm">Chargement…</div>
            )}
            {!creativeLoading && creativeMissions.length === 0 && (
              <div className="rounded-2xl border border-dashed border-border bg-card/30 p-10 text-center">
                <Palette className="h-10 w-10 mx-auto text-muted-foreground/50 mb-3" />
                <p className="font-semibold text-sm">Aucune mission créative pour le moment</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Vos commandes de création graphique ou vidéo apparaîtront ici.
                </p>
              </div>
            )}
            {creativeMissions.length > 0 && (
              <div className="space-y-3">
                {creativeMissions.map((m) => (
                  <CreativeMissionProviderCard
                    key={m.id}
                    mission={m}
                    onDeliver={() => setDeliverModal(m)}
                    onStart={() => startCreativeMutation.mutate(m.id)}
                    isStarting={
                      startCreativeMutation.isPending && startCreativeMutation.variables === m.id
                    }
                  />
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      {deliverModal && (
        <DeliverCreativeModal mission={deliverModal} onClose={() => setDeliverModal(null)} />
      )}

      {impossibleModal.open && impossibleModal.mission && (
        <PoseImpossibleModal
          missionId={impossibleModal.mission.id}
          missionType={impossibleModal.mission.mission_type}
          scheduledDate={impossibleModal.mission.scheduled_date}
          payeeUserId={userId}
          onSuccess={() => {
            setImpossibleModal({ open: false, mission: null });
            void refetch();
          }}
          onCancel={() => setImpossibleModal({ open: false, mission: null })}
        />
      )}
    </div>
  );
}

const EMPLACEMENT_LABELS: Record<string, string> = {
  flancs_complets: "Flancs lat. G+D",
  portiere_gauche: "Portière gauche (conducteur)",
  portiere_droite: "Portière droite (passager)",
  hayon_vitre_arriere: "Hayon / vitre arrière",
  capot: "Capot avant",
};

const AD_FORMAT_LABELS: Record<string, string> = {
  covering_total: "Covering total",
  demi_covering: "Demi-covering",
  stickers: "Stickers",
  affiche: "Affiche",
  boxled: "Écran LED",
};

function CampaignPlacementBadge({ mission }: { mission: InstallationMission }) {
  const camp = mission.campaign;
  if (!camp?.ad_format && !camp?.emplacement_support) return null;
  return (
    <div className="flex flex-wrap gap-1.5 mt-2">
      {camp.ad_format && (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-secondary text-muted-foreground border border-border">
          <Tag className="h-3 w-3" />
          {AD_FORMAT_LABELS[camp.ad_format] ?? camp.ad_format}
        </span>
      )}
      {camp.emplacement_support && (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300 border border-amber-300 dark:border-amber-700">
          📍 {EMPLACEMENT_LABELS[camp.emplacement_support] ?? camp.emplacement_support}
        </span>
      )}
    </div>
  );
}

function AvailableMissionCard({
  mission,
  onAccept,
  isAccepting,
}: {
  mission: InstallationMission;
  onAccept: (m: InstallationMission) => void;
  isAccepting: boolean;
}) {
  const typeLabel = MISSION_TYPE_LABELS[mission.mission_type] ?? mission.mission_type;

  return (
    <div className="rounded-xl border-2 border-orange-400/50 bg-orange-500/5 dark:bg-orange-500/10 p-5">
      <div className="flex items-start gap-3 justify-between mb-3">
        <div className="min-w-0">
          <div className="font-semibold text-sm">
            {typeLabel} — <span className="font-mono text-xs">{mission.id.slice(0, 8)}</span>
          </div>
          {mission.campaign?.title && (
            <div className="text-xs font-medium text-foreground/80 mt-0.5">
              {mission.campaign.title}
            </div>
          )}
          {mission.location_address && (
            <div className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5">
              <MapPin className="h-3 w-3 shrink-0" />
              {mission.location_address}
              {mission.location_city && `, ${mission.location_city}`}
            </div>
          )}
          <CampaignPlacementBadge mission={mission} />
        </div>
        <span className="shrink-0 px-2.5 py-1 rounded-full text-xs font-semibold bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300">
          À saisir
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs text-muted-foreground mb-4">
        {mission.scheduled_date && (
          <div className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 shrink-0" />
            {new Date(mission.scheduled_date).toLocaleDateString("fr-FR", {
              weekday: "short",
              day: "2-digit",
              month: "long",
              year: "numeric",
            })}
          </div>
        )}
        {mission.scheduled_time_slot && (
          <div className="flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 shrink-0" />
            {
              {
                matin: "Matin",
                apres_midi: "Après-midi",
                journee: "Journée",
                flexible: "Flexible",
              }[mission.scheduled_time_slot]
            }
          </div>
        )}
        <div className="flex items-center gap-1.5 font-semibold text-foreground">
          <ChevronRight className="h-3.5 w-3.5 shrink-0" />
          {(mission.fee_cents / 100).toFixed(2)} €
        </div>
      </div>

      <button
        onClick={() => onAccept(mission)}
        disabled={isAccepting}
        className="w-full sm:w-auto flex items-center justify-center gap-2 rounded-lg bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white px-5 py-2.5 text-sm font-semibold transition"
      >
        {isAccepting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Acceptation…
          </>
        ) : (
          "Accepter cette mission"
        )}
      </button>
    </div>
  );
}

function CreativeMissionProviderCard({
  mission,
  onDeliver,
  onStart,
  isStarting,
}: {
  mission: CreativeMission;
  onDeliver: () => void;
  onStart: () => void;
  isStarting: boolean;
}) {
  const statusLabel = CREATIVE_STATUS_LABELS[mission.status];
  const statusColor = CREATIVE_STATUS_COLORS[mission.status];
  const serviceLabel = CREATIVE_SERVICE_LABELS[mission.service_type];

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="flex items-start gap-3 justify-between mb-3">
        <div>
          <div className="font-semibold text-sm">{serviceLabel}</div>
          <div className="text-xs text-muted-foreground font-mono mt-0.5">
            {mission.id.slice(0, 8)}
          </div>
          {mission.amount_cents > 0 && (
            <div className="text-xs text-muted-foreground mt-0.5">
              Rémunération : {(mission.provider_payout_cents / 100).toFixed(2)} € net
            </div>
          )}
        </div>
        <span className={`shrink-0 px-2.5 py-1 rounded-full text-xs font-semibold ${statusColor}`}>
          {statusLabel}
        </span>
      </div>

      {mission.status === "revision_requested" && mission.revision_note && (
        <div className="rounded-lg bg-amber-500/10 border border-amber-500/30 p-3 text-xs mb-3">
          <p className="font-semibold text-amber-700 dark:text-amber-300">Révision demandée</p>
          <p className="mt-0.5 text-muted-foreground">« {mission.revision_note} »</p>
        </div>
      )}

      <div className="border-t border-border pt-3 mt-1 flex flex-wrap gap-2">
        {mission.status === "accepted" && (
          <button
            onClick={onStart}
            disabled={isStarting}
            className="flex items-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 text-sm font-semibold transition disabled:opacity-60"
          >
            {isStarting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Démarrer la mission
          </button>
        )}
        {(mission.status === "in_progress" || mission.status === "revision_requested") && (
          <button
            onClick={onDeliver}
            className="flex items-center gap-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 px-4 py-2 text-sm font-semibold transition"
          >
            Livrer ma création
          </button>
        )}
      </div>
    </div>
  );
}

const PROOF_TYPE_LABELS: Record<string, string> = {
  face_avant: "Face avant",
  face_arriere: "Face arrière",
  profil_gauche: "Côté conducteur",
  profil_droit: "Côté passager",
  avant: "Avant",
  pendant: "Pendant",
  apres: "Après",
};

function PhotoReviewPanel({ missionId }: { missionId: string }) {
  const [expanded, setExpanded] = useState(false);
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({});

  const { data: proofs, isLoading } = useMissionProofs(missionId);

  useEffect(() => {
    if (!proofs?.length || !expanded) return;
    async function refresh() {
      const entries = await Promise.all(
        (proofs ?? []).map(async (p) => {
          const { data } = await supabase.storage
            .from("installation-validations")
            .createSignedUrl(p.storage_path, 3600);
          return [p.id, data?.signedUrl ?? p.storage_url ?? ""] as [string, string];
        }),
      );
      setSignedUrls(Object.fromEntries(entries));
    }
    void refresh();
  }, [proofs, expanded]);

  return (
    <div className="border-t border-border pt-3 mt-1">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition"
      >
        <Images className="h-4 w-4 shrink-0" />
        Voir mes 4 photos envoyées
        <span className="text-[10px] ml-auto">{expanded ? "▲" : "▼"}</span>
      </button>

      {expanded && (
        <div className="mt-3 space-y-3">
          {isLoading && <p className="text-xs text-muted-foreground">Chargement des photos…</p>}
          {!isLoading && proofs && proofs.length === 0 && (
            <p className="text-xs text-muted-foreground">
              Aucune photo enregistrée pour cette mission.
            </p>
          )}
          {proofs && proofs.length > 0 && (
            <>
              <div className="grid grid-cols-2 gap-2">
                {proofs.map((p) => {
                  const url = signedUrls[p.id] || p.storage_url;
                  return (
                    <div key={p.id} className="flex flex-col gap-1">
                      <p className="text-[10px] font-semibold text-muted-foreground">
                        {PROOF_TYPE_LABELS[p.proof_type] ?? p.proof_type}
                      </p>
                      {url ? (
                        <a
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="relative block group"
                        >
                          <img
                            src={url}
                            alt={PROOF_TYPE_LABELS[p.proof_type] ?? p.proof_type}
                            className="w-full aspect-[4/3] object-cover rounded-lg border border-border group-hover:border-orange-400 transition"
                            onError={(e) => {
                              (e.target as HTMLImageElement).style.display = "none";
                            }}
                          />
                          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 bg-black/30 rounded-lg transition">
                            <ExternalLink className="h-5 w-5 text-white" />
                          </div>
                        </a>
                      ) : (
                        <div className="aspect-[4/3] rounded-lg border border-dashed border-border flex items-center justify-center text-[10px] text-muted-foreground">
                          Lien expiré
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              <p className="text-[10px] text-muted-foreground">
                Cliquez sur une photo pour l'ouvrir en grand · Liens valides 1h
              </p>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function MissionCard({
  mission,
  onReportImpossible,
}: {
  mission: InstallationMission;
  onReportImpossible: ((m: InstallationMission) => void) | null;
}) {
  const [validateOpen, setValidateOpen] = useState(false);
  const { data: authData } = { data: { session: null } };
  void authData;

  const isWithin24h = (): boolean => {
    if (!mission.scheduled_date) return true;
    const day = new Date(mission.scheduled_date);
    day.setHours(0, 0, 0, 0);
    const deadline = new Date(day.getTime() + 24 * 60 * 60 * 1000);
    return new Date() <= deadline;
  };

  const canReportImpossible =
    onReportImpossible !== null &&
    ["assigned", "en_route", "in_progress"].includes(mission.status) &&
    isWithin24h();

  const statusLabel = MISSION_STATUS_LABELS[mission.status] ?? mission.status;
  const statusColor = MISSION_STATUS_COLORS[mission.status] ?? "text-gray-600 bg-gray-100";
  const typeLabel = MISSION_TYPE_LABELS[mission.mission_type] ?? mission.mission_type;

  const canValidate = mission.status === "in_progress" && mission.mission_type === "pose";

  return (
    <>
      {validateOpen && (
        <ValidateInstallationModal
          missionId={mission.id}
          missionType={mission.mission_type}
          payeeUserId={mission.payee_user_id ?? ""}
          adFormat={mission.campaign?.ad_format}
          emplacementSupport={mission.campaign?.emplacement_support}
          onSuccess={() => setValidateOpen(false)}
          onCancel={() => setValidateOpen(false)}
        />
      )}
      <div className="rounded-xl border border-border bg-card p-5">
        <div className="flex items-start gap-3 justify-between mb-3">
          <div className="min-w-0">
            <div className="font-semibold text-sm">
              {typeLabel} — <span className="font-mono text-xs">{mission.id.slice(0, 8)}</span>
            </div>
            {mission.campaign?.title && (
              <div className="text-xs font-medium text-foreground/80 mt-0.5">
                {mission.campaign.title}
              </div>
            )}
            {mission.location_address && (
              <div className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5">
                <MapPin className="h-3 w-3 shrink-0" />
                {mission.location_address}
                {mission.location_city && `, ${mission.location_city}`}
              </div>
            )}
            <CampaignPlacementBadge mission={mission} />
          </div>
          <span
            className={`shrink-0 px-2.5 py-1 rounded-full text-xs font-semibold ${statusColor}`}
          >
            {statusLabel}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs text-muted-foreground mb-4">
          {mission.scheduled_date && (
            <div className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 shrink-0" />
              {new Date(mission.scheduled_date).toLocaleDateString("fr-FR", {
                weekday: "short",
                day: "2-digit",
                month: "long",
                year: "numeric",
              })}
            </div>
          )}
          {mission.scheduled_time_slot && (
            <div className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 shrink-0" />
              {
                {
                  matin: "Matin",
                  apres_midi: "Après-midi",
                  journee: "Journée",
                  flexible: "Flexible",
                }[mission.scheduled_time_slot]
              }
            </div>
          )}
          <div className="flex items-center gap-1.5">
            <ChevronRight className="h-3.5 w-3.5 shrink-0" />
            Rémunération : {(mission.fee_cents / 100).toFixed(2)} €
          </div>
        </div>

        {/* Alerte pose impossible déjà signalée */}
        {mission.status === "failed_technical_impossible" && (
          <div className="rounded-lg bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-700 p-3 text-sm text-rose-700 dark:text-rose-300">
            <p className="font-semibold">Pose impossible signalée (art. 15bis)</p>
            {(mission as unknown as { pose_impossible_reason?: string }).pose_impossible_reason && (
              <p className="mt-1 text-xs opacity-80">
                Motif :{" "}
                {(mission as unknown as { pose_impossible_reason?: string }).pose_impossible_reason}
              </p>
            )}
            <p className="mt-1 text-xs opacity-70">
              Remboursement annonceur en cours de traitement — délai : 7 jours ouvrés.
            </p>
          </div>
        )}

        {/* Bouton signalement — visible uniquement dans la fenêtre 24h */}
        {canReportImpossible && (
          <div className="border-t border-border pt-3 mt-1">
            <button
              onClick={() => onReportImpossible!(mission)}
              className="rounded-lg bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/40 px-4 py-2 text-sm font-semibold hover:bg-rose-500/20 transition"
            >
              ⚠️ Signaler une pose impossible
            </button>
            <p className="text-xs text-muted-foreground mt-1.5">
              Délai : 24h après la date de pose prévue (art. 15bis CGU)
            </p>
          </div>
        )}

        {/* Délai dépassé — bouton désactivé avec explication */}
        {onReportImpossible !== null &&
          ["assigned", "en_route", "in_progress"].includes(mission.status) &&
          !isWithin24h() && (
            <div className="border-t border-border pt-3 mt-1">
              <p className="text-xs text-muted-foreground">
                Délai de signalement dépassé (art. 15bis — 24h après la date prévue). Contactez
                MoveSpot par email si nécessaire.
              </p>
            </div>
          )}

        {/* Bouton valider la pose */}
        {canValidate && (
          <div className="border-t border-border pt-3 mt-1">
            <button
              onClick={() => setValidateOpen(true)}
              className="w-full sm:w-auto rounded-lg bg-green-600 hover:bg-green-700 text-white px-5 py-2.5 text-sm font-semibold transition"
            >
              📸 Valider la pose (4 photos)
            </button>
          </div>
        )}

        {/* Photos envoyées — consultables après soumission */}
        {(mission.status === "pending_validation" || mission.status === "validated") && (
          <PhotoReviewPanel missionId={mission.id} />
        )}
      </div>
    </>
  );
}
