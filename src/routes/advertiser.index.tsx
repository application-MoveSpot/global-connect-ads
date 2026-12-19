import { createFileRoute, Link } from "@tanstack/react-router";
import { Instagram, MoreVertical } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useServerFn } from "@tanstack/react-start";
import { LogoLink } from "@/components/app/LogoLink";
import { FAQChatbot } from "@/components/app/FAQChatbot";
import { RouteSummary } from "@/components/shared/RouteSummary";
import { CreativeFiles } from "@/components/shared/CreativeFiles";
import { StatusHistory } from "@/components/shared/StatusHistory";
import { CampaignStepper } from "@/components/shared/CampaignStepper";
import { MobilityMap } from "@/components/shared/MobilityMap";
import { downloadCsv } from "@/lib/exportCsv";
import { computeAmortizationDays } from "@/lib/payments/setup-fee";
import { NetworkErrorBanner } from "@/components/app/NetworkErrorBanner";
import { CampaignMetricsRow } from "@/components/advertiser/CampaignMetricsRow";
import { RouteError } from "@/components/app/RouteError";
import { OnboardingModal } from "@/components/advertiser/OnboardingModal";
import { getMyReferralStats } from "@/lib/referral/advertiser-referral.functions";
import { AdvertiserReports } from "@/components/advertiser/AdvertiserReports";
import { AdvertiserCreativeMissions } from "@/components/advertiser/AdvertiserCreativeMissions";
import { AdvertiserChatWidget } from "@/components/advertiser/AdvertiserChatWidget";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";
import { useAdvertiserDashboard, type AdvertiserReq } from "@/hooks/useAdvertiserDashboard";
import { CampaignCancellationDialog } from "@/components/advertiser/CampaignCancellationDialog";

type Step = {
  icon: string;
  title: string;
  desc: string;
  done: boolean;
  cta: { label: string; to: string; hash?: string } | null;
};

export const Route = createFileRoute("/advertiser/")({
  head: () => ({
    meta: [
      { title: "Espace annonceur — MoveSpot" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: AnnonceurDashboard,
  errorComponent: ({ error }: { error: Error }) => <RouteError error={error} />,
});

function AnnonceurDashboard() {
  const { t, i18n } = useTranslation();
  const dateLocale = i18n.language;
  const {
    loading,
    loadError,
    retrying,
    profile,
    userId,
    requests,
    balanceCents,
    paying,
    savingRegion,
    loadWithRetry,
    handlePay,
    handleRegionChange,
    logout,
  } = useAdvertiserDashboard();
  const isIndividual = profile?.account_type === "individual";
  const [cancelingCampaign, setCancelingCampaign] = useState<AdvertiserReq | null>(null);

  const exportCsv = () => {
    const rows = requests.map((r) => ({
      id: r.id,
      spot: r.spot_name,
      localisation: r.spot_location ?? "",
      statut: r.status,
      paiement: r.payment_status,
      installation: r.installation_status ?? "",
      prix_total_eur: r.total_price ?? "",
      prix_par_jour_eur: r.spot_price ?? "",
      jours: r.days_count ?? "",
      impressions_par_jour: r.estimated_impressions_per_day ?? "",
      date_creation: r.created_at,
    }));
    downloadCsv(rows, `movespot-campagnes-${new Date().toISOString().slice(0, 10)}.csv`);
  };

  if (loading && !loadError) return <LoadingSkeleton variant="page" />;

  return (
    <div className="min-h-screen bg-background overflow-x-hidden">
      <OnboardingModal isIndividual={isIndividual} />
      <header className="sticky top-0 z-40 border-t-2 border-t-primary border-b border-border backdrop-blur-sm light-band">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between gap-2">
          <LogoLink />
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-sm text-muted-foreground hidden lg:inline">
              {profile?.full_name}
              {profile?.company ? ` · ${profile.company}` : ""}
            </span>
            <a
              href="https://www.instagram.com/movespot_pub/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram MoveSpot"
              className="rounded-full p-2 hover:bg-secondary transition text-muted-foreground hover:text-foreground"
            >
              <Instagram className="h-4 w-4" />
            </a>
            <Link
              to="/advertiser/profil"
              className="text-sm rounded-full border border-border px-3 py-2 hover:bg-secondary transition"
            >
              {t("profile.title")}
            </Link>
            <Link
              to="/parametres"
              className="hidden sm:inline-flex text-sm rounded-full border border-border px-3 py-2 hover:bg-secondary transition"
            >
              {t("common.settings")}
            </Link>
            <button
              onClick={logout}
              className="hidden sm:inline-flex text-sm rounded-full border border-border px-3 py-2 hover:bg-secondary transition"
            >
              {t("common.logout")}
            </button>
            {/* Mobile fallback — menu "⋮" visible uniquement sous sm */}
            <DropdownMenu>
              <DropdownMenuTrigger
                className="sm:hidden rounded-full p-2 hover:bg-secondary transition text-muted-foreground hover:text-foreground"
                aria-label="Menu"
              >
                <MoreVertical className="h-5 w-5" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-[160px]">
                <DropdownMenuItem asChild>
                  <Link to="/parametres" className="cursor-pointer">
                    {t("common.settings")}
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="cursor-pointer text-destructive focus:text-destructive"
                  onSelect={logout}
                >
                  {t("common.logout")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      {loadError && (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-4">
          <NetworkErrorBanner
            message={loadError}
            onRetry={() => loadWithRetry(true)}
            retrying={retrying}
          />
        </div>
      )}

      <main id="main-content" className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-5">
          <div className="min-w-0 text-left">
            <div className="mb-3 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.22em] text-primary">
              <span className="h-2 w-2 rounded-full bg-primary" />
              {t("advertiser.space_eyebrow")}
            </div>
            <h1 className="font-display text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
              {t("advertiser.my_campaigns")}
            </h1>
            <p className="mt-2 text-base text-muted-foreground">
              {t("advertiser.campaigns_subtitle")}
            </p>
          </div>
          <div className="flex gap-1.5 flex-wrap md:flex-nowrap md:overflow-x-auto pb-0.5 shrink-0">
            <Link
              to="/advertiser/portefeuille"
              className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium whitespace-nowrap hover:bg-secondary transition"
            >
              {t("advertiser.nav.wallet", { balance: (balanceCents / 100).toFixed(2) })}
            </Link>
            {isIndividual ? (
              <>
                <Link
                  to="/advertiser/pack"
                  className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium whitespace-nowrap hover:bg-secondary transition"
                >
                  {t("advertiser.nav.packs")}
                </Link>
                <Link
                  to="/advertiser/exemples"
                  className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium whitespace-nowrap hover:bg-secondary transition"
                >
                  {t("advertiser.nav.examples")}
                </Link>
              </>
            ) : (
              <>
                <Link
                  to="/providers"
                  className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium whitespace-nowrap hover:bg-secondary transition"
                >
                  {t("advertiser.nav.providers")}
                </Link>
                <Link
                  to="/advertiser/etude-marche"
                  className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium whitespace-nowrap hover:bg-secondary transition"
                >
                  {t("advertiser.nav.market_study")}
                </Link>
              </>
            )}
            <Link
              to="/advertiser/briefs"
              className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium whitespace-nowrap hover:bg-secondary transition"
            >
              {t("advertiser.nav.briefs")}
            </Link>
            <Link
              to="/advertiser/messages"
              className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium whitespace-nowrap hover:bg-secondary transition"
            >
              {t("advertiser.nav.messages")}
            </Link>
            <Link
              to="/advertiser/calendrier"
              className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium whitespace-nowrap hover:bg-secondary transition"
            >
              {t("advertiser.nav.calendar")}
            </Link>
            <Link
              to="/advertiser/remboursement"
              className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium whitespace-nowrap hover:bg-secondary transition"
            >
              {t("advertiser.nav.refunds")}
            </Link>
            <Link
              to="/advertiser/factures"
              className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium whitespace-nowrap hover:bg-secondary transition"
            >
              Factures
            </Link>
            <Link
              to="/advertiser/conseil-ia"
              className="rounded-full border border-primary/50 bg-primary/10 text-primary px-3 py-1.5 text-xs font-semibold whitespace-nowrap hover:bg-primary/20 transition"
            >
              {t("advertiser.nav.conseil_ia")}
            </Link>
            <Link
              to="/advertiser/briefs/nouveau"
              className="rounded-full bg-primary text-primary-foreground px-4 py-1.5 text-xs font-semibold whitespace-nowrap hover:bg-primary/90 transition"
            >
              {isIndividual ? t("advertiser.nav.new_brief") : t("advertiser.nav.new_campaign")}
            </Link>
            {!isIndividual && (
              <Link
                to="/"
                hash="spots"
                className="rounded-full border border-primary/40 bg-primary/10 text-primary px-3 py-1.5 text-xs font-semibold whitespace-nowrap hover:bg-primary/20 transition"
              >
                {t("advertiser.nav.browse_spots")}
              </Link>
            )}
            {requests.length > 0 && (
              <button
                type="button"
                onClick={exportCsv}
                className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium whitespace-nowrap hover:bg-secondary transition"
              >
                {t("common.export_csv")}
              </button>
            )}
          </div>
        </div>

        {/* Region selector */}
        <div className="mb-6 flex items-center gap-3 flex-wrap">
          <label className="text-sm text-muted-foreground shrink-0">
            {t("advertiser.target_region_label")}
          </label>
          <select
            value={profile?.target_region ?? ""}
            onChange={(e) => handleRegionChange(e.target.value)}
            disabled={savingRegion}
            className="rounded-lg border border-border bg-card px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
          >
            <option value="">{t("advertiser.region_none")}</option>
            <option value="europe">{t("region.europe")}</option>
            <option value="moyen_orient">{t("region.moyen_orient")}</option>
            <option value="afrique">{t("region.afrique")}</option>
            <option value="asie">{t("region.asie")}</option>
            <option value="amerique">{t("region.amerique")}</option>
          </select>
          {savingRegion && (
            <span className="text-xs text-muted-foreground">{t("common.saving")}</span>
          )}
        </div>

        {requests.length === 0 ? (
          <AdvertiserOnboarding isIndividual={isIndividual} />
        ) : (
          <div className="space-y-3">
            {requests.map((r) => (
              <div
                key={r.id}
                className="rounded-xl border border-primary/20 bg-card p-5 flex flex-col gap-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <div className="font-semibold">{r.spot_name}</div>
                    <div className="text-xs text-muted-foreground">
                      {r.spot_location} · {r.spot_price}€/jour
                    </div>
                    <p className="text-sm text-muted-foreground mt-2 line-clamp-2 max-w-xl">
                      {r.message}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <Badge status={r.status} />
                    <span className="text-xs text-muted-foreground">
                      {new Date(r.created_at).toLocaleDateString(dateLocale)}
                    </span>
                  </div>
                </div>
                <CampaignStepper
                  status={r.status}
                  paymentStatus={r.payment_status}
                  installationStatus={r.installation_status}
                  subscriptionStatus={r.subscription_status}
                />
                {r.admin_notes && (
                  <div className="rounded-lg bg-primary/5 border border-primary/20 p-3 text-xs">
                    <strong>{t("common.reason_label")}</strong> {r.admin_notes}
                  </div>
                )}
                <StatusHistory
                  entityType="campaign_status"
                  entityId={r.id}
                  statusLabel={{
                    pending: t("advertiser.campaign.status_pending"),
                    approved: t("advertiser.campaign.status_approved"),
                    rejected: t("advertiser.campaign.status_rejected"),
                  }}
                  triggerLabel={t("advertiser.campaign.status_history_label")}
                />
                <RouteSummary
                  zones={r.route_zones}
                  waypoints={r.route_waypoints}
                  pois={r.route_pois}
                  impressionsPerDay={r.estimated_impressions_per_day}
                  days={r.days_count}
                />
                <CreativeFiles paths={r.creative_files} />
                <CampaignMetricsRow
                  campaignId={r.id}
                  status={r.status}
                  paymentStatus={r.payment_status}
                />
                {r.status === "approved" && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <PaymentBadge status={r.payment_status} />
                    {r.subscription_status && <SubscriptionBadge status={r.subscription_status} />}
                    {r.payment_status !== "paid" && r.total_price != null && (
                      <button
                        onClick={() => handlePay(r)}
                        disabled={paying === r.id}
                        className="rounded-full bg-primary text-primary-foreground px-4 py-2 text-sm font-semibold hover:bg-primary/90 transition disabled:opacity-60"
                      >
                        {paying === r.id
                          ? t("advertiser.paying")
                          : `${t("advertiser.pay_with_wallet")} (${Number(r.total_price).toFixed(2)} €)`}
                      </button>
                    )}
                    <Link
                      to="/advertiser/suivi/$campaignId"
                      params={{ campaignId: r.id }}
                      className="inline-flex items-center gap-2 rounded-full bg-primary/10 text-primary px-4 py-2 text-sm font-semibold hover:bg-primary/20 transition"
                    >
                      {t("advertiser.campaign.track")}
                    </Link>
                    {r.payment_status === "paid" && (
                      <Link
                        to="/advertiser/facture/$campaignId"
                        params={{ campaignId: r.id }}
                        className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold hover:bg-secondary transition"
                      >
                        {t("advertiser.campaign.invoice")}
                      </Link>
                    )}
                    {(r.installation_status === "approved" ||
                      r.installation_status === "pending_approval") && (
                      <Link
                        to="/advertiser/suivi/$campaignId"
                        params={{ campaignId: r.id }}
                        className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition ${r.installation_status === "approved" ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20" : "border-amber-500/40 bg-amber-500/10 text-amber-700 hover:bg-amber-500/20"}`}
                      >
                        📸{" "}
                        {r.installation_status === "approved"
                          ? t("advertiser.campaign.installation_approved")
                          : t("advertiser.campaign.installation_pending")}
                      </Link>
                    )}
                    {r.installation_status === "approved" && (
                      <Link
                        to="/advertiser/avis/$campaignId"
                        params={{ campaignId: r.id }}
                        className="inline-flex items-center gap-2 rounded-full border border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400 px-4 py-2 text-sm font-semibold hover:bg-amber-500/20 transition"
                      >
                        ⭐ {t("advertiser.campaign.leave_review")}
                      </Link>
                    )}
                    {!["cancelled", "cancellation_pending", "completed"].includes(r.status) &&
                      (() => {
                        const daysElapsed = r.start_date
                          ? Math.floor((Date.now() - new Date(r.start_date).getTime()) / 86_400_000)
                          : 0;
                        const dailyRateCents = Math.round((r.spot_price ?? 0) * 100);
                        const amortDays = computeAmortizationDays(
                          {
                            installer: r.installer_total_cost_cents,
                            creative:
                              r.creative_ownership === "movespot" ? r.creative_cost_cents : null,
                          },
                          dailyRateCents,
                        );
                        const inEngagement =
                          r.start_date && isFinite(amortDays) && daysElapsed < amortDays;
                        const remaining = isFinite(amortDays)
                          ? Math.max(0, amortDays - daysElapsed)
                          : 0;

                        return inEngagement ? (
                          <button
                            disabled
                            title={`Période d'engagement contractuelle — encore ${remaining} jour${remaining > 1 ? "s" : ""} avant résiliation sans pénalité (J${daysElapsed}/${amortDays})`}
                            className="inline-flex items-center gap-1.5 rounded-full border border-border/40 bg-secondary/30 text-muted-foreground px-4 py-2 text-sm font-medium cursor-not-allowed opacity-60"
                          >
                            🔒 Engagement J{daysElapsed}/{amortDays}
                          </button>
                        ) : (
                          <button
                            onClick={() => setCancelingCampaign(r)}
                            className="inline-flex items-center gap-1.5 rounded-full border border-destructive/30 bg-destructive/5 text-destructive px-4 py-2 text-sm font-semibold hover:bg-destructive/10 transition"
                          >
                            Résilier
                          </button>
                        );
                      })()}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {!isIndividual &&
          requests.some((r) => ["approved", "paid", "completed"].includes(r.status)) && (
            <section className="mt-16">
              <h2 className="mb-5 font-display text-3xl font-bold leading-tight tracking-tight">
                {t("advertiser.analytics.title")}
              </h2>
              <AnalyticsDashboard requests={requests} />
            </section>
          )}

        {userId && <AdvertiserCreativeMissions userId={userId} />}

        <section className="mt-16">
          <AdvertiserReports />
        </section>

        <section className="mt-16">
          <h2 className="mb-2 font-display text-3xl font-bold leading-tight tracking-tight">
            {t("advertiser.map_title")}
          </h2>
          <p className="text-sm text-muted-foreground mb-4">{t("advertiser.map_desc")}</p>
          <MobilityMap />
        </section>

        <section className="mt-16">
          <ReferralWidget />
        </section>

        <div className="mt-10 rounded-xl border border-border bg-secondary/20 p-4 text-xs text-muted-foreground">
          {t("advertiser.ip_notice")}
        </div>
      </main>
      {cancelingCampaign && (
        <CampaignCancellationDialog
          campaign={cancelingCampaign}
          open={!!cancelingCampaign}
          onClose={() => setCancelingCampaign(null)}
          onDone={() => {
            setCancelingCampaign(null);
            loadWithRetry();
          }}
        />
      )}
      <FAQChatbot
        audience="advertiser"
        userContext={[
          `Solde portefeuille : ${(balanceCents / 100).toFixed(2)} €`,
          `Type de compte : ${isIndividual ? "particulier / événementiel" : "entreprise / professionnel"}`,
        ].join("\n")}
        suggestions={
          isIndividual
            ? [
                "Quel pack choisir pour mon mariage ?",
                "Combien de temps avant l'événement dois-je publier ?",
                "Comment choisir la zone de diffusion ?",
                "Puis-je annuler si personne n'accepte mon brief ?",
                "Comment fonctionne le paiement par portefeuille ?",
              ]
            : [
                "Comment payer ma campagne validée ?",
                "Combien de temps dure la validation de ma campagne ?",
                "Quels contenus publicitaires sont interdits ?",
                "Comment recharger mon portefeuille ?",
                "À quoi sert un brief ?",
              ]
        }
      />
      <AdvertiserChatWidget />
    </div>
  );
}

function AdvertiserOnboarding({ isIndividual }: { isIndividual: boolean }) {
  const { t } = useTranslation();

  const stepsIndividual = [
    {
      icon: "✅",
      title: t("advertiser.onboarding.step_i1_title"),
      desc: t("advertiser.onboarding.step_i1_desc"),
      done: true,
      cta: null,
    },
    {
      icon: "🎪",
      title: t("advertiser.onboarding.step_i2_title"),
      desc: t("advertiser.onboarding.step_i2_desc"),
      done: false,
      cta: { label: t("advertiser.onboarding.step_i2_cta"), to: "/advertiser/pack" } as const,
    },
    {
      icon: "📋",
      title: t("advertiser.onboarding.step_i3_title"),
      desc: t("advertiser.onboarding.step_i3_desc"),
      done: false,
      cta: {
        label: t("advertiser.onboarding.step_i3_cta"),
        to: "/advertiser/briefs/nouveau",
      } as const,
    },
    {
      icon: "🚗",
      title: t("advertiser.onboarding.step_i4_title"),
      desc: t("advertiser.onboarding.step_i4_desc"),
      done: false,
      cta: null,
    },
  ] satisfies Step[];

  const stepsBusiness = [
    {
      icon: "✅",
      title: t("advertiser.onboarding.step_b1_title"),
      desc: t("advertiser.onboarding.step_b1_desc"),
      done: true,
      cta: null,
    },
    {
      icon: "🔍",
      title: t("advertiser.onboarding.step_b2_title"),
      desc: t("advertiser.onboarding.step_b2_desc"),
      done: false,
      cta: {
        label: t("advertiser.onboarding.step_b2_cta"),
        to: "/advertiser/briefs/nouveau",
      } as const,
    },
    {
      icon: "📋",
      title: t("advertiser.onboarding.step_b3_title"),
      desc: t("advertiser.onboarding.step_b3_desc"),
      done: false,
      cta: {
        label: t("advertiser.onboarding.step_b3_cta"),
        to: "/advertiser/briefs/nouveau",
      } as const,
    },
    {
      icon: "🚀",
      title: t("advertiser.onboarding.step_b4_title"),
      desc: t("advertiser.onboarding.step_b4_desc"),
      done: false,
      cta: null,
    },
  ] satisfies Step[];

  const steps = isIndividual ? stepsIndividual : stepsBusiness;

  return (
    <div className="rounded-2xl border border-border bg-card p-8 max-w-2xl mx-auto">
      <div className="text-center mb-8">
        <div className="text-4xl mb-3">{isIndividual ? "🎉" : "📣"}</div>
        <h2 className="font-display text-2xl font-bold">
          {isIndividual
            ? t("advertiser.onboarding.title_individual")
            : t("advertiser.onboarding.title_business")}
        </h2>
        <p className="text-muted-foreground text-sm mt-2">
          {isIndividual
            ? t("advertiser.onboarding.subtitle_individual")
            : t("advertiser.onboarding.subtitle_business")}
        </p>
        {isIndividual && (
          <Link
            to="/advertiser/exemples"
            className="inline-block mt-3 text-xs text-primary hover:underline"
          >
            {t("advertiser.onboarding.see_examples")}
          </Link>
        )}
      </div>

      <ol className="space-y-4">
        {steps.map((step, i) => (
          <li
            key={i}
            className={`flex gap-4 rounded-xl p-4 transition ${step.done ? "bg-emerald-500/5 border border-emerald-500/20" : i === 1 ? "bg-primary/5 border border-primary/20" : "bg-secondary/30 border border-border"}`}
          >
            <div
              className={`flex-shrink-0 w-9 h-9 rounded-full flex items-center justify-center text-lg font-bold ${step.done ? "bg-emerald-500/15 text-emerald-600" : i === 1 ? "bg-primary/15 text-primary" : "bg-secondary text-muted-foreground"}`}
            >
              {step.done ? "✓" : i + 1}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-sm">
                  {step.icon} {step.title}
                </span>
                {step.done && (
                  <span className="text-xs text-emerald-600 font-medium bg-emerald-500/10 px-2 py-0.5 rounded-full">
                    {t("advertiser.onboarding.done")}
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{step.desc}</p>
              {step.cta && "hash" in step.cta ? (
                <Link
                  to={step.cta.to}
                  hash={step.cta.hash}
                  className="inline-block mt-2 rounded-full bg-primary text-primary-foreground px-4 py-1.5 text-xs font-semibold hover:bg-primary/90 transition"
                >
                  {step.cta.label}
                </Link>
              ) : step.cta ? (
                <Link
                  to={step.cta.to}
                  className="inline-block mt-2 rounded-full border border-primary/40 text-primary px-4 py-1.5 text-xs font-semibold hover:bg-primary/10 transition"
                >
                  {step.cta.label}
                </Link>
              ) : null}
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-6 pt-5 border-t border-border flex items-center justify-between flex-wrap gap-3">
        <p className="text-xs text-muted-foreground">
          {isIndividual
            ? t("advertiser.onboarding.wallet_tip_individual")
            : t("advertiser.onboarding.wallet_tip_business")}
        </p>
        <Link
          to="/advertiser/portefeuille"
          className="text-xs text-primary font-semibold hover:underline"
        >
          {t("advertiser.onboarding.load_wallet")}
        </Link>
      </div>
    </div>
  );
}

function ReferralWidget() {
  const { t } = useTranslation();
  const statsFn = useServerFn(getMyReferralStats);
  const [code, setCode] = useState<string | null>(null);
  const [credited, setCredited] = useState(0);
  const [pending, setPending] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    void (
      statsFn({ data: {} }) as Promise<
        | { ok: false }
        | {
            ok: true;
            referralCode: string;
            rewards: Array<{
              id: string;
              status: string;
              credited_at: string | null;
              created_at: string;
            }>;
          }
      >
    )
      .then((res) => {
        if (!res.ok) return;
        setCode(res.referralCode);
        setCredited(res.rewards.filter((r) => r.status === "credited").length);
        setPending(res.rewards.filter((r) => r.status === "pending").length);
      })
      .catch(() => {
        // Échec silencieux — le widget de parrainage est optionnel
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const inviteUrl = code ? `${window.location.origin}/advertiser/inscription?invite=${code}` : null;

  const handleCopy = async () => {
    if (!inviteUrl) return;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard unavailable — select text fallback
    }
  };

  if (!code) return null;

  return (
    <div className="rounded-2xl border border-border bg-card p-6">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h2 className="font-display text-xl font-bold mb-1">
            🎁 {t("advertiser.referral.title")}
          </h2>
          <p className="text-sm text-muted-foreground max-w-md">{t("advertiser.referral.desc")}</p>
        </div>
        <div className="flex gap-4 text-center shrink-0">
          <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 px-5 py-3">
            <div className="text-2xl font-bold text-emerald-600 tabular-nums">{credited}</div>
            <div className="text-xs text-muted-foreground mt-0.5">
              {t("advertiser.referral.credited")}
            </div>
          </div>
          {pending > 0 && (
            <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 px-5 py-3">
              <div className="text-2xl font-bold text-amber-600 tabular-nums">{pending}</div>
              <div className="text-xs text-muted-foreground mt-0.5">
                {t("advertiser.referral.pending")}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="mt-5 flex items-center gap-2 flex-wrap">
        <div className="flex-1 min-w-0 rounded-lg border border-border bg-secondary/30 px-4 py-2.5 text-sm font-mono truncate select-all">
          {inviteUrl}
        </div>
        <button
          onClick={handleCopy}
          className="shrink-0 rounded-lg bg-primary text-primary-foreground px-4 py-2.5 text-sm font-semibold hover:bg-primary/90 transition"
        >
          {copied ? t("advertiser.referral.copied") : t("advertiser.referral.copy")}
        </button>
      </div>

      <p className="mt-3 text-xs text-muted-foreground">{t("advertiser.referral.bonus_detail")}</p>
    </div>
  );
}

function Badge({ status }: { status: string }) {
  const { t } = useTranslation();
  const cls: Record<string, string> = {
    pending: "bg-secondary text-foreground",
    approved: "bg-signal/20 text-signal",
    rejected: "bg-destructive/20 text-destructive",
  };
  const label = t(`campaign_status.${status}`, { defaultValue: status });
  return (
    <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${cls[status] ?? cls.pending}`}>
      {label}
    </span>
  );
}

function PaymentBadge({ status }: { status: string }) {
  const { t } = useTranslation();
  const cls: Record<string, string> = {
    unpaid: "bg-amber-500/20 text-amber-700 dark:text-amber-300",
    paid: "bg-signal/20 text-signal",
    refunded: "bg-secondary text-foreground",
    partial_refund: "bg-secondary text-foreground",
  };
  const labels: Record<string, string> = {
    unpaid: t("payment_status.unpaid"),
    paid: `${t("payment_status.paid")} ✓`,
    refunded: t("payment_status.refunded"),
    partial_refund: t("payment_status.refunded"),
  };
  const label = labels[status] ?? status;
  return (
    <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${cls[status] ?? cls.unpaid}`}>
      {label}
    </span>
  );
}

function SubscriptionBadge({ status }: { status: string }) {
  const { t } = useTranslation();
  const map: Record<string, { label: string; cls: string }> = {
    trialing: { label: t("common.status.active"), cls: "bg-signal/20 text-signal" },
    active: { label: t("common.status.active"), cls: "bg-signal/20 text-signal" },
    past_due: { label: t("common.status.pending"), cls: "bg-destructive/20 text-destructive" },
    unpaid: { label: t("payment_status.unpaid"), cls: "bg-destructive/20 text-destructive" },
    canceled: { label: t("common.status.cancelled"), cls: "bg-secondary text-foreground" },
    incomplete: {
      label: t("common.status.pending"),
      cls: "bg-amber-500/20 text-amber-700 dark:text-amber-300",
    },
  };
  const s = map[status];
  if (!s) return null;
  return <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${s.cls}`}>{s.label}</span>;
}

function AnalyticsDashboard({ requests }: { requests: AdvertiserReq[] }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const done = requests.filter((r) => ["approved", "paid", "completed"].includes(r.status));
  const totalImpressions = done.reduce((sum, r) => {
    return sum + (r.estimated_impressions_per_day ?? 0) * (r.days_count ?? 1);
  }, 0);
  const totalSpend = done.reduce((sum, r) => sum + (r.total_price ?? 0), 0);
  const cpm = totalImpressions > 0 ? (totalSpend / totalImpressions) * 1000 : 0;

  const zoneCount: Record<string, number> = {};
  for (const r of done) {
    for (const z of r.route_zones ?? []) {
      zoneCount[z] = (zoneCount[z] ?? 0) + 1;
    }
  }
  const topZones = Object.entries(zoneCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  const maxZone = topZones[0]?.[1] ?? 1;

  return (
    <div className="space-y-4">
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="rounded-3xl border border-primary/20 bg-primary/5 p-6 text-center space-y-2">
          <p className="text-xs uppercase tracking-widest text-muted-foreground">
            {t("advertiser.analytics.campaigns_count")}
          </p>
          <p className="font-display text-4xl font-bold tracking-tight text-primary sm:text-5xl">
            {done.length}
          </p>
        </div>
        <div className="rounded-3xl border border-primary/30 bg-primary/5 p-6 text-center space-y-2">
          <p className="text-xs uppercase tracking-widest text-muted-foreground">
            {t("advertiser.analytics.total_impressions")}
          </p>
          <p className="font-display text-4xl font-bold tracking-tight text-primary sm:text-5xl">
            {totalImpressions.toLocaleString(locale)}
          </p>
        </div>
        <div className="rounded-3xl border border-primary/20 bg-primary/5 p-6 text-center space-y-2">
          <p className="text-xs uppercase tracking-widest text-muted-foreground">
            {t("advertiser.analytics.cpm")}
          </p>
          <p className="font-display text-4xl font-bold tracking-tight sm:text-5xl">
            {cpm > 0
              ? cpm.toLocaleString(locale, {
                  style: "currency",
                  currency: "EUR",
                  maximumFractionDigits: 2,
                })
              : "—"}
          </p>
        </div>
      </div>
      {topZones.length > 0 && (
        <div className="rounded-2xl border border-primary/20 bg-card p-5">
          <h3 className="font-semibold mb-4">{t("advertiser.analytics.top_zones")}</h3>
          <div className="space-y-2.5">
            {topZones.map(([zone, count]) => (
              <div key={zone} className="flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <span className="text-sm font-medium truncate block">{zone}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <div className="w-28 h-2 rounded-full bg-secondary overflow-hidden">
                    <div
                      className="h-full rounded-full bg-primary/60 transition-all"
                      style={{ width: `${(count / maxZone) * 100}%` }}
                    />
                  </div>
                  <span className="text-xs text-muted-foreground w-6 text-right tabular-nums">
                    {count}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
