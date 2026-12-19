import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { AppHeader } from "@/components/app/AppHeader";
import { LogoLink } from "@/components/app/LogoLink";
import { RouteError } from "@/components/app/RouteError";
import {
  Video,
  Image,
  FileText,
  Clock,
  CheckCircle,
  AlertCircle,
  ExternalLink,
} from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/createur/")({
  head: () => ({
    meta: [
      { title: "Espace créateur — MoveSpot" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: CreateurDashboard,
  errorComponent: ({ error }: { error: Error }) => <RouteError error={error} />,
});

type CreateurProfile = {
  id: string;
  full_name: string;
  company: string;
  status: string;
  specialties: string[];
  stripe_connect_onboarded: boolean;
};

type AssignedCampaign = {
  id: string;
  spot_name: string;
  company: string;
  start_date: string | null;
  end_date: string | null;
  creative_cost_cents: number | null;
  creative_ownership: string | null;
  creative_payout_status: string | null;
  status: string;
  ad_format: string | null;
  creative_files: string[];
};

const SPECIALTY_LABELS: Record<string, string> = {
  video: "Vidéo",
  graphisme: "Graphisme",
  photo: "Photo",
  motion_design: "Motion design",
  illustration: "Illustration",
};

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: React.ElementType }> = {
  pending: {
    label: "En cours",
    color: "text-amber-600 bg-amber-50 dark:bg-amber-950/30",
    icon: Clock,
  },
  active: {
    label: "Active",
    color: "text-green-600 bg-green-50 dark:bg-green-950/30",
    icon: CheckCircle,
  },
  completed: {
    label: "Terminée",
    color: "text-blue-600 bg-blue-50 dark:bg-blue-950/30",
    icon: CheckCircle,
  },
  cancelled: {
    label: "Résiliée",
    color: "text-red-600 bg-red-50 dark:bg-red-950/30",
    icon: AlertCircle,
  },
};

function fmtEur(cents: number | null | undefined) {
  if (!cents) return "—";
  return (cents / 100).toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
}

function fmtDate(d: string | null) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function CreateurDashboard() {
  const [profile, setProfile] = useState<CreateurProfile | null>(null);
  const [campaigns, setCampaigns] = useState<AssignedCampaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    async function load() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }

      const { data: prof } = await supabase
        .from("createur_profiles")
        .select("id, full_name, company, status, specialties, stripe_connect_onboarded")
        .eq("user_id", user.id)
        .maybeSingle();

      if (!prof) {
        setNotFound(true);
        setLoading(false);
        return;
      }
      setProfile(prof as CreateurProfile);

      const { data: camps } = await supabase
        .from("campaign_requests")
        .select(
          "id, spot_name, company, start_date, end_date, creative_cost_cents, creative_ownership, creative_payout_status, status, ad_format, creative_files",
        )
        .eq("createur_user_id", user.id)
        .order("created_at", { ascending: false });

      setCampaigns((camps ?? []) as AssignedCampaign[]);
      setLoading(false);
    }
    load();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin h-8 w-8 rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4 p-6">
        <LogoLink />
        <p className="text-muted-foreground text-center">
          Aucun profil créateur trouvé pour ce compte.
        </p>
        <Link
          to="/createur/inscription"
          className="rounded-full bg-primary text-primary-foreground px-6 py-2.5 text-sm font-semibold"
        >
          Créer mon profil
        </Link>
      </div>
    );
  }

  const pendingPayouts = campaigns.filter((c) => c.creative_payout_status === "pending");
  const totalEarned = campaigns
    .filter((c) => c.creative_payout_status === "paid")
    .reduce((s, c) => s + (c.creative_cost_cents ?? 0), 0);

  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
        {/* En-tête profil */}
        <div className="rounded-2xl border border-border bg-card p-5 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-widest mb-1">Créateur</p>
            <h1 className="text-xl font-bold">{profile?.full_name}</h1>
            {profile?.company && <p className="text-sm text-muted-foreground">{profile.company}</p>}
            <div className="flex flex-wrap gap-1.5 mt-2">
              {profile?.specialties.map((s) => (
                <span
                  key={s}
                  className="rounded-full bg-primary/10 text-primary px-2.5 py-0.5 text-xs font-medium"
                >
                  {SPECIALTY_LABELS[s] ?? s}
                </span>
              ))}
            </div>
          </div>
          <span
            className={`text-xs font-semibold rounded-full px-2.5 py-1 ${profile?.status === "approved" ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" : "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"}`}
          >
            {profile?.status === "approved" ? "✓ Approuvé" : "En attente"}
          </span>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-border bg-card p-4">
            <p className="text-xs text-muted-foreground mb-1">Missions assignées</p>
            <p className="text-2xl font-bold">{campaigns.length}</p>
          </div>
          <div className="rounded-xl border border-border bg-card p-4">
            <p className="text-xs text-muted-foreground mb-1">Total encaissé</p>
            <p className="text-2xl font-bold">{fmtEur(totalEarned)}</p>
          </div>
        </div>

        {/* Paiements en attente */}
        {pendingPayouts.length > 0 && (
          <div className="rounded-xl border border-amber-400/50 bg-amber-50 dark:bg-amber-950/30 p-4">
            <p className="text-sm font-semibold text-amber-800 dark:text-amber-300 mb-1">
              💰 {pendingPayouts.length} paiement{pendingPayouts.length > 1 ? "s" : ""} en attente
            </p>
            <p className="text-xs text-amber-700 dark:text-amber-400">
              MoveSpot traitera le virement une fois la campagne validée.
            </p>
          </div>
        )}

        {/* Stripe Connect */}
        {!profile?.stripe_connect_onboarded && (
          <div className="rounded-xl border border-blue-400/50 bg-blue-50 dark:bg-blue-950/30 p-4">
            <p className="text-sm font-semibold text-blue-800 dark:text-blue-300 mb-1">
              Configurez votre compte de paiement
            </p>
            <p className="text-xs text-blue-700 dark:text-blue-400 mb-3">
              Connectez Stripe pour recevoir vos virements automatiquement.
            </p>
            <Link
              to="/createur/inscription"
              className="text-xs font-semibold text-blue-700 dark:text-blue-300 underline"
            >
              Finaliser mon inscription →
            </Link>
          </div>
        )}

        {/* Liste des missions */}
        <div>
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-widest mb-3">
            Mes missions créatives
          </h2>
          {campaigns.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground text-sm">
              Aucune mission assignée pour l'instant.
            </div>
          ) : (
            <div className="space-y-3">
              {campaigns.map((c) => {
                const cfg = STATUS_CONFIG[c.status] ?? STATUS_CONFIG.pending;
                const Icon = cfg.icon;
                return (
                  <div key={c.id} className="rounded-xl border border-border bg-card p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-sm">{c.spot_name}</p>
                        <p className="text-xs text-muted-foreground">{c.company}</p>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${cfg.color}`}
                      >
                        <Icon className="h-3 w-3" />
                        {cfg.label}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <div>
                        <p className="text-muted-foreground">Début</p>
                        <p className="font-medium">{fmtDate(c.start_date)}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Fin</p>
                        <p className="font-medium">{fmtDate(c.end_date)}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Honoraires</p>
                        <p className="font-medium">{fmtEur(c.creative_cost_cents)}</p>
                      </div>
                    </div>
                    {c.creative_payout_status && c.creative_payout_status !== "none" && (
                      <div
                        className={`text-xs font-medium rounded-lg px-3 py-1.5 ${c.creative_payout_status === "paid" ? "bg-green-50 text-green-700 dark:bg-green-950/30 dark:text-green-400" : "bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400"}`}
                      >
                        {c.creative_payout_status === "paid"
                          ? "✓ Virement effectué"
                          : "⏳ Virement en attente"}
                      </div>
                    )}
                    {c.creative_ownership === "movespot" && (
                      <p className="text-[11px] text-muted-foreground">
                        📁 Livrables conservés par MoveSpot — réutilisation possible sur d'autres
                        campagnes.
                      </p>
                    )}
                    {c.creative_files.length > 0 && (
                      <p className="text-[11px] text-primary font-medium">
                        {c.creative_files.length} fichier{c.creative_files.length > 1 ? "s" : ""}{" "}
                        livré{c.creative_files.length > 1 ? "s" : ""}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
