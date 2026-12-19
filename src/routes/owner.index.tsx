import { createFileRoute, Link } from "@tanstack/react-router";
import { Instagram } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useState, lazy, Suspense } from "react";
import { useServerFn } from "@tanstack/react-start";
import { VehicleOcrModal } from "@/components/owner/VehicleOcrModal";
import {
  recommendVehiclePrice,
  type PricingRecommendation,
} from "@/lib/ai/owner-pricing.functions";
import { supabase } from "@/integrations/supabase/client";
import { LogoLink } from "@/components/app/LogoLink";
import { FAQChatbot } from "@/components/app/FAQChatbot";
import { RouteSummary } from "@/components/shared/RouteSummary";
import { CreativeFiles } from "@/components/shared/CreativeFiles";
import { OwnerConnectCard } from "@/components/owner/OwnerConnectCard";
import { VigAlerte } from "@/components/owner/VigAlerte";
import { useVehiclePhotoUrls } from "@/hooks/useVehiclePhotoUrls";
import { NotificationBell } from "@/components/app/NotificationBell";
import { NetworkErrorBanner } from "@/components/app/NetworkErrorBanner";
import { RouteError } from "@/components/app/RouteError";
import { SignalementDialog } from "@/components/shared/SignalementDialog";
import { WeatherInstallCheck } from "@/components/provider/WeatherInstallCheck";
import { StripeComplianceBanner } from "@/components/owner/StripeComplianceBanner";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";
import { useOwnerDashboard, type OwnerVehicle, type OwnerRequest } from "@/hooks/useOwnerDashboard";

const MobilityMap = lazy(() =>
  import("@/components/shared/MobilityMap").then((m) => ({ default: m.MobilityMap })),
);

export const Route = createFileRoute("/owner/")({
  head: () => ({
    meta: [
      { title: "Espace propriétaire — MoveSpot" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: DashboardPage,
  errorComponent: ({ error }: { error: Error }) => <RouteError error={error} />,
});

const TYPE_LABELS: Record<string, string> = {
  camion_led: "Camion LED",
  food_truck: "Food truck",
  van: "Van utilitaire",
  taxi: "Taxi / VTC",
  voiture: "Voiture",
  scooter: "Scooter livraison",
  velo_cargo: "Vélo cargo",
  velo_remorque: "Vélo remorque",
  triporteur: "Triporteur",
  tutuk: "Tutuk",
  autre: "Autre",
};

function DashboardPage() {
  const { t, i18n } = useTranslation();
  const dateLocale = i18n.language;
  const [tab, setTab] = useState<"vehicles" | "requests">("vehicles");
  const [ocrOpen, setOcrOpen] = useState(false);
  const {
    loading,
    loadError,
    retrying,
    userId,
    profile,
    vehicles,
    requests,
    loadWithRetry,
    respond,
    logout,
    exportVehiclesCsv,
    exportRequestsCsv,
  } = useOwnerDashboard();

  if (loading && !loadError) return <LoadingSkeleton variant="page" />;

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-t-2 border-t-cyan-400 border-b border-border backdrop-blur-sm light-band">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between gap-4">
          <LogoLink />
          <div className="flex items-center gap-2">
            <NotificationBell userId={userId} />
            <a
              href="https://www.instagram.com/movespot_pub/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram MoveSpot"
              className="rounded-full p-1.5 hover:bg-muted transition text-muted-foreground hover:text-foreground"
            >
              <Instagram className="h-4 w-4" />
            </a>
            <Link
              to="/owner/profil"
              className="text-sm text-muted-foreground hover:text-foreground"
            >
              {t("profile.title")}
            </Link>
            <Link to="/parametres" className="text-sm text-muted-foreground hover:text-foreground">
              {t("common.settings")}
            </Link>
            <button
              onClick={logout}
              className="text-sm text-muted-foreground hover:text-foreground"
            >
              {t("common.logout")}
            </button>
          </div>
        </div>
      </header>

      <StripeComplianceBanner
        stripeConnectAccountId={profile?.stripe_connect_account_id}
        payoutsEnabled={profile?.stripe_payouts_enabled ?? true}
        requirementsDue={profile?.stripe_requirements_due ?? []}
      />

      {loadError && (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-4">
          <NetworkErrorBanner
            message={loadError}
            onRetry={() => loadWithRetry(true)}
            retrying={retrying}
          />
        </div>
      )}

      <main id="main-content" className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8">
        <div className="min-w-0 text-left">
          <div className="mb-3 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.22em] text-primary">
            <span className="h-2 w-2 rounded-full bg-primary" />
            {t("owner.space_eyebrow")}
          </div>
          <h1 className="font-display text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
            {t("owner.dashboard_title")}
          </h1>
          <p className="mt-2 text-base text-muted-foreground">{t("owner.dashboard_subtitle")}</p>
        </div>
        {/* Alerte vigilance Urssaf — s'affiche uniquement si nécessaire */}
        <VigAlerte />
        <OwnerConnectCard />

        {(vehicles.length > 0 || requests.length > 0) && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-3xl border border-border bg-card p-6 text-center space-y-2">
              <p className="text-xs uppercase tracking-widest text-muted-foreground">
                {t("owner.kpi_approved_vehicles")}
              </p>
              <p className="font-display text-4xl font-bold tracking-tight sm:text-5xl">
                {vehicles.filter((v) => v.status === "approved").length}
              </p>
            </div>
            <div className="rounded-3xl border border-warning/20 bg-warning/5 p-6 text-center space-y-2">
              <p className="text-xs uppercase tracking-widest text-muted-foreground">
                {t("owner.kpi_pending_requests")}
              </p>
              <p className="font-display text-4xl font-bold tracking-tight text-warning sm:text-5xl">
                {requests.filter((r) => !r.owner_response).length}
              </p>
            </div>
            <div className="rounded-3xl border border-primary/20 bg-primary/5 p-6 text-center space-y-2">
              <p className="text-xs uppercase tracking-widest text-muted-foreground">
                {t("owner.kpi_active_campaigns")}
              </p>
              <p className="font-display text-4xl font-bold tracking-tight text-primary sm:text-5xl">
                {requests.filter((r) => r.status === "approved").length}
              </p>
            </div>
            <div className="rounded-3xl border border-signal/20 bg-signal/5 p-6 text-center space-y-2">
              <p className="text-xs uppercase tracking-widest text-muted-foreground">
                {t("owner.kpi_month_revenue")}
              </p>
              <p className="font-display text-4xl font-bold tracking-tight text-signal sm:text-5xl">
                {(() => {
                  const key = new Date().toISOString().slice(0, 7);
                  const total = requests
                    .filter(
                      (r) =>
                        ["approved", "paid", "completed"].includes(r.status) &&
                        r.created_at.startsWith(key),
                    )
                    .reduce((s, r) => s + (r.total_price ?? 0), 0);
                  return total.toLocaleString(dateLocale, {
                    style: "currency",
                    currency: "EUR",
                    maximumFractionDigits: 0,
                  });
                })()}
              </p>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex gap-2 flex-wrap">
            <Tab
              active={tab === "vehicles"}
              onClick={() => setTab("vehicles")}
              count={vehicles.length}
            >
              {t("owner.my_vehicles")}
            </Tab>
            <Tab
              active={tab === "requests"}
              onClick={() => setTab("requests")}
              count={requests.length}
              pendingCount={requests.filter((r) => !r.owner_response).length}
            >
              {t("owner.requests_tab")}
            </Tab>
            <Link
              to="/owner/briefs"
              className="px-4 py-2 rounded-lg text-sm font-medium bg-secondary text-foreground hover:bg-secondary/80 transition"
            >
              {t("owner.nav_briefs")}
            </Link>
            <Link
              to="/owner/tracking"
              className="px-4 py-2 rounded-lg text-sm font-medium bg-primary/10 text-primary hover:bg-primary/20 transition"
            >
              {t("owner.nav_tracking")}
            </Link>
            <Link
              to="/owner/flotte"
              className="px-4 py-2 rounded-lg text-sm font-medium bg-accent text-accent-foreground hover:opacity-90 transition"
            >
              {t("owner.nav_fleet")}
            </Link>
            <Link
              to="/owner/flotte/import"
              className="px-4 py-2 rounded-lg text-sm font-medium bg-secondary text-foreground hover:bg-secondary/80 transition"
            >
              {t("owner.nav_import")}
            </Link>
            <Link
              to="/owner/flotte/qr"
              className="px-4 py-2 rounded-lg text-sm font-medium bg-secondary text-foreground hover:bg-secondary/80 transition"
            >
              {t("owner.nav_qr")}
            </Link>
            <Link
              to="/owner/carte"
              className="px-4 py-2 rounded-lg text-sm font-medium bg-secondary text-foreground hover:bg-secondary/80 transition"
            >
              {t("owner.nav_carte")}
            </Link>
            <Link
              to="/owner/historique"
              className="px-4 py-2 rounded-lg text-sm font-medium bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/20 transition"
            >
              {t("owner.nav_historique")}
            </Link>
            <Link
              to="/owner/portefeuille"
              className="px-4 py-2 rounded-lg text-sm font-medium bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/20 transition"
            >
              Portefeuille
            </Link>
            <Link
              to="/owner/parrainage"
              className="px-4 py-2 rounded-lg text-sm font-medium bg-violet-500/10 text-violet-700 dark:text-violet-400 hover:bg-violet-500/20 transition"
            >
              {t("owner.nav_parrainage")}
            </Link>
            <Link
              to="/owner/messages"
              className="px-4 py-2 rounded-lg text-sm font-medium bg-secondary text-foreground hover:bg-secondary/80 transition"
            >
              {t("owner.nav_messages")}
            </Link>
          </div>
          <div className="flex gap-2">
            {tab === "vehicles" && vehicles.length > 0 && (
              <button
                type="button"
                onClick={exportVehiclesCsv}
                className="rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold hover:bg-secondary transition"
              >
                {t("common.export_csv")}
              </button>
            )}
            {tab === "requests" && requests.length > 0 && (
              <button
                type="button"
                onClick={exportRequestsCsv}
                className="rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold hover:bg-secondary transition"
              >
                {t("common.export_csv")}
              </button>
            )}
            {tab === "vehicles" && (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setOcrOpen(true)}
                  className="rounded-full border border-primary/40 bg-primary/5 text-primary px-4 py-2 text-sm font-semibold hover:bg-primary/10 transition flex items-center gap-1.5"
                >
                  <svg
                    className="w-4 h-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2" />
                    <rect x="7" y="7" width="10" height="10" rx="1" />
                  </svg>
                  Scanner carte grise
                </button>
                <Link
                  to="/owner/vehicules/nouveau"
                  className="rounded-full bg-primary text-primary-foreground px-5 py-2 text-sm font-semibold hover:bg-primary/90 transition"
                >
                  + {t("owner.add_vehicle")}
                </Link>
              </div>
            )}
          </div>
        </div>

        {tab === "vehicles" ? (
          vehicles.length === 0 ? (
            <OwnerVehicleOnboarding stripeConnected={profile?.stripe_payouts_enabled ?? false} />
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {vehicles.map((v) => (
                <OwnerVehicleCard key={v.id} v={v} />
              ))}
            </div>
          )
        ) : requests.length === 0 ? (
          <OwnerRequestsEmpty
            hasVehicles={vehicles.length > 0}
            hasApproved={vehicles.some((v) => v.status === "approved")}
          />
        ) : (
          <div className="space-y-4">
            {requests.map((r) => (
              <div key={r.id} className="rounded-2xl border border-border bg-card p-6">
                <div className="flex flex-wrap items-start justify-between gap-4 mb-3">
                  <div>
                    <div className="text-xs uppercase tracking-widest text-muted-foreground">
                      {r.spot_name}
                    </div>
                    <h3 className="font-display text-xl font-bold mt-1">{r.company}</h3>
                  </div>
                  <div className="text-right">
                    <ResponseBadge response={r.owner_response} />
                    <div className="text-xs text-muted-foreground mt-1">
                      {new Date(r.created_at).toLocaleString(dateLocale)}
                    </div>
                  </div>
                </div>
                <div className="rounded-lg bg-secondary/40 p-4 text-sm mb-4 whitespace-pre-wrap">
                  {r.message}
                </div>
                <RouteSummary
                  zones={r.route_zones}
                  waypoints={r.route_waypoints}
                  pois={r.route_pois}
                  impressionsPerDay={r.estimated_impressions_per_day}
                  days={r.days_count}
                />
                <CreativeFiles paths={r.creative_files} />
                {r.admin_notes && (
                  <div className="rounded-lg bg-primary/5 border border-primary/20 p-3 text-xs mb-4">
                    <strong>{t("owner.reason_label")}</strong> {r.admin_notes}
                  </div>
                )}
                {r.owner_response === "pending" && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => respond(r.id, "accepted")}
                      className="rounded-lg bg-signal/20 text-signal border border-signal/40 px-4 py-2 text-sm font-semibold hover:bg-signal/30"
                    >
                      ✓ {t("common.accept")}
                    </button>
                    <button
                      onClick={() => respond(r.id, "rejected")}
                      className="rounded-lg bg-destructive/15 text-destructive border border-destructive/40 px-4 py-2 text-sm font-semibold hover:bg-destructive/25"
                    >
                      ✕ {t("common.reject")}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        <section className="mt-16">
          <h2 className="mb-2 font-display text-3xl font-bold leading-tight tracking-tight">
            {t("owner.map_title")}
          </h2>
          <p className="text-sm text-muted-foreground mb-4">{t("owner.map_desc")}</p>
          <Suspense fallback={<div className="h-64 rounded-xl bg-secondary/40 animate-pulse" />}>
            <MobilityMap ownerMode />
          </Suspense>
        </section>
        <div className="mt-6 flex justify-end">
          <SignalementDialog contextUrl="/owner" triggerLabel={t("owner.signalement_label")} />
        </div>
      </main>

      {ocrOpen && <VehicleOcrModal onClose={() => setOcrOpen(false)} />}

      <FAQChatbot
        audience="owner"
        suggestions={[
          t("owner.faq_suggestion_1"),
          t("owner.faq_suggestion_2"),
          t("owner.faq_suggestion_3"),
          t("owner.faq_suggestion_4"),
          t("owner.faq_suggestion_5"),
        ]}
      />
    </div>
  );
}

function OwnerVehicleOnboarding({ stripeConnected }: { stripeConnected: boolean }) {
  const { t } = useTranslation();

  const steps = [
    {
      icon: "✅",
      title: t("owner.onboarding_step1_title"),
      desc: t("owner.onboarding_step1_desc"),
      done: true,
      cta: null,
    },
    {
      icon: "🚗",
      title: t("owner.onboarding_step2_title"),
      desc: t("owner.onboarding_step2_desc"),
      done: false,
      cta: { label: t("owner.onboarding_step2_cta"), to: "/owner/vehicules/nouveau" } as const,
    },
    {
      icon: "🔍",
      title: t("owner.onboarding_step3_title"),
      desc: t("owner.onboarding_step3_desc"),
      done: false,
      cta: null,
    },
    {
      icon: "💳",
      title: t("owner.onboarding_step4_title"),
      desc: t("owner.onboarding_step4_desc"),
      done: stripeConnected,
      cta: stripeConnected
        ? null
        : ({ label: t("owner.onboarding_step4_cta"), to: "/owner/stripe-connect" } as const),
    },
    {
      icon: "📣",
      title: t("owner.onboarding_step5_title"),
      desc: t("owner.onboarding_step5_desc"),
      done: false,
      cta: null,
    },
  ];

  return (
    <div className="rounded-2xl border border-border bg-card p-8 max-w-2xl mx-auto">
      <div className="text-center mb-8">
        <div className="text-4xl mb-3">🚀</div>
        <h2 className="font-display text-2xl font-bold">{t("owner.onboarding_title")}</h2>
        <p className="text-muted-foreground text-sm mt-2">{t("owner.onboarding_desc")}</p>
      </div>

      <ol className="space-y-3">
        {steps.map((step, i) => (
          <li
            key={i}
            className={`flex gap-4 rounded-xl p-4 transition ${
              step.done
                ? "bg-emerald-500/5 border border-emerald-500/20"
                : i === 1
                  ? "bg-primary/5 border border-primary/20"
                  : "bg-secondary/30 border border-border"
            }`}
          >
            <div
              className={`flex-shrink-0 w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold ${
                step.done
                  ? "bg-emerald-500/15 text-emerald-600"
                  : i === 1
                    ? "bg-primary/15 text-primary"
                    : "bg-secondary text-muted-foreground"
              }`}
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
                    {t("owner.onboarding_step_done")}
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{step.desc}</p>
              {step.cta && (
                <Link
                  to={step.cta.to}
                  className={`inline-block mt-2 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                    i === 1
                      ? "bg-primary text-primary-foreground hover:bg-primary/90"
                      : "border border-border text-foreground hover:bg-secondary"
                  }`}
                >
                  {step.cta.label}
                </Link>
              )}
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-6 pt-5 border-t border-border">
        <p className="text-xs text-muted-foreground text-center">{t("owner.onboarding_footer")}</p>
        <div className="flex justify-center gap-3 mt-3">
          <Link
            to="/owner/flotte/import"
            className="text-xs text-primary hover:underline font-medium"
          >
            {t("owner.onboarding_import")}
          </Link>
          <Link to="/owner/flotte/qr" className="text-xs text-primary hover:underline font-medium">
            {t("owner.onboarding_qr")}
          </Link>
          <Link to="/owner/carte" className="text-xs text-primary hover:underline font-medium">
            {t("owner.onboarding_carte")}
          </Link>
        </div>
      </div>
    </div>
  );
}

function OwnerRequestsEmpty({
  hasVehicles,
  hasApproved,
}: {
  hasVehicles: boolean;
  hasApproved: boolean;
}) {
  const { t } = useTranslation();

  if (!hasVehicles) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-card/40 p-10 text-center max-w-lg mx-auto">
        <div className="text-3xl mb-3">🚗</div>
        <h3 className="font-semibold mb-1">{t("owner.no_vehicle_title")}</h3>
        <p className="text-sm text-muted-foreground mb-4">{t("owner.no_vehicle_desc")}</p>
        <Link
          to="/owner/vehicules/nouveau"
          className="rounded-full bg-primary text-primary-foreground px-5 py-2 text-sm font-semibold hover:bg-primary/90 transition"
        >
          {t("owner.add_vehicle")}
        </Link>
      </div>
    );
  }

  if (!hasApproved) {
    return (
      <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-10 text-center max-w-lg mx-auto">
        <div className="text-3xl mb-3">⏳</div>
        <h3 className="font-semibold mb-1">{t("owner.validation_pending_title")}</h3>
        <p className="text-sm text-muted-foreground">{t("owner.validation_pending_desc")}</p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-dashed border-border bg-card/40 p-10 text-center max-w-lg mx-auto">
      <div className="text-3xl mb-3">📭</div>
      <h3 className="font-semibold mb-1">{t("owner.no_requests_title")}</h3>
      <p className="text-sm text-muted-foreground mb-4">{t("owner.no_requests_desc")}</p>
      <p className="text-xs text-muted-foreground">{t("owner.no_requests_hint")}</p>
      <Link
        to="/owner/briefs"
        className="inline-block mt-3 rounded-full border border-border px-4 py-2 text-sm font-semibold hover:bg-secondary transition"
      >
        {t("owner.open_briefs_link")}
      </Link>
    </div>
  );
}

function Tab({
  active,
  onClick,
  count,
  pendingCount,
  children,
}: {
  active: boolean;
  onClick: () => void;
  count: number;
  pendingCount?: number;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition ${active ? "bg-primary text-primary-foreground" : "bg-secondary text-foreground hover:bg-secondary/80"}`}
    >
      {children} <span className="opacity-60">({count})</span>
      {(pendingCount ?? 0) > 0 && (
        <span className="bg-signal text-white text-xs font-bold leading-none px-1.5 py-0.5 rounded-full">
          {pendingCount}
        </span>
      )}
    </button>
  );
}

function OwnerVehicleCard({ v }: { v: OwnerVehicle }) {
  const { t } = useTranslation();
  const photoUrls = useVehiclePhotoUrls(v.photos);
  const typeLabel = t(`vehicle_types.${v.type}`, { defaultValue: TYPE_LABELS[v.type] ?? v.type });
  const formatLabel =
    v.format_publicitaire === "boxled"
      ? t("owner.format_boxled")
      : v.format_publicitaire || t(`owner.vehicle_formats.${v.type}`, "—");
  const [pricing, setPricing] = useState<PricingRecommendation | null>(null);
  const [pricingLoading, setPricingLoading] = useState(false);

  const handleGetPricing = async () => {
    setPricingLoading(true);
    try {
      const rec = await recommendVehiclePrice({ data: { vehicleId: v.id } });
      setPricing(rec);
    } catch {
      // silencieux
    } finally {
      setPricingLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-6">
      {photoUrls[0] && (
        <div className="relative overflow-hidden rounded-lg mb-4 h-40 w-full">
          <img
            src={photoUrls[0]}
            alt={v.name}
            className="w-full h-full object-cover"
            loading="lazy"
            decoding="async"
          />
          <div className="absolute bottom-0 left-0 right-0 h-[22%] backdrop-blur-md bg-black/10 pointer-events-none" />
        </div>
      )}
      <div className="flex items-start justify-between gap-2 mb-2">
        <h3 className="font-display text-lg font-bold">{v.name}</h3>
        <StatusBadge status={v.status} />
      </div>

      {/* Type & format publicitaire */}
      <div className="flex flex-wrap gap-1.5 mb-3">
        <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium">
          {typeLabel}
        </span>
        <span className="rounded-full bg-primary/10 text-primary px-2.5 py-0.5 text-xs font-medium">
          {formatLabel}
        </span>
        {v.condition && (
          <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs">
            {t(`owner.vehicle_condition.${v.condition}`, v.condition)}
          </span>
        )}
      </div>

      {/* Caractéristiques */}
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground mb-3">
        {v.surface_m2 != null && <span>{t("owner.vehicle_surface", { value: v.surface_m2 })}</span>}
        {v.km_per_day != null && (
          <span>{t("owner.vehicle_km_per_day", { value: v.km_per_day })}</span>
        )}
      </div>

      {/* Zones */}
      {v.zones && v.zones.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-3">
          {v.zones.map((z) => (
            <span
              key={z}
              className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground"
            >
              {z}
            </span>
          ))}
        </div>
      )}

      {/* Météo — conditions pose sur la zone principale, uniquement pour les véhicules disponibles */}
      {v.status === "approved" && v.zones && v.zones.length > 0 && (
        <WeatherInstallCheck zone={v.zones[0]} />
      )}

      <div className="flex items-center gap-3 flex-wrap">
        <div className="font-display text-xl font-bold text-primary">
          {t("owner.vehicle_price_day", { price: v.price_per_day })}
        </div>
        {v.status === "approved" && !pricing && (
          <button
            type="button"
            disabled={pricingLoading}
            onClick={handleGetPricing}
            className="text-xs px-3 py-1 rounded-full border border-primary/30 text-primary dark:text-primary hover:bg-primary/10 disabled:opacity-60 transition-colors"
          >
            {pricingLoading ? (
              <span className="flex items-center gap-1.5">
                <span className="inline-block w-2.5 h-2.5 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                {t("owner.ai_pricing_loading")}
              </span>
            ) : (
              t("owner.ai_pricing_cta")
            )}
          </button>
        )}
      </div>

      {pricing && (
        <div className="mt-2 rounded-xl border border-primary/30 bg-primary/10 p-3 text-xs space-y-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-primary dark:text-primary">
              {t("owner.ai_pricing_title", { price: pricing.suggested })}
            </span>
            <span className="text-muted-foreground">
              {t("owner.ai_pricing_range", { min: pricing.min, max: pricing.max })}
            </span>
            <button
              type="button"
              onClick={() => setPricing(null)}
              className="ml-auto text-muted-foreground hover:text-foreground text-[10px]"
            >
              ✕
            </button>
          </div>
          <p className="text-muted-foreground leading-relaxed">{pricing.rationale}</p>
          {pricing.factors.length > 0 && (
            <ul className="space-y-0.5 text-muted-foreground">
              {pricing.factors.map((f, i) => (
                <li key={i}>• {f}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {v.admin_notes && (
        <div className="mt-3 text-xs rounded-lg bg-secondary/40 p-3 border border-border">
          <strong>{t("owner.note_label")}</strong> {v.admin_notes}
        </div>
      )}

      <div className="mt-3 pt-3 border-t border-border">
        <Link
          to="/owner/vehicules/$vehicleId"
          params={{ vehicleId: v.id }}
          className="text-xs text-muted-foreground hover:text-foreground underline"
        >
          {t("owner.vehicle_edit_link")}
        </Link>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const { t } = useTranslation();
  const cls: Record<string, string> = {
    pending: "bg-secondary text-foreground",
    approved: "bg-signal/20 text-signal",
    rejected: "bg-destructive/15 text-destructive",
    paused: "bg-muted text-muted-foreground",
  };
  const labels: Record<string, string> = {
    pending: t("owner.status_pending"),
    approved: t("owner.status_approved"),
    rejected: t("owner.status_rejected"),
    paused: t("owner.status_paused"),
  };
  const label = labels[status] ?? status;
  const c = cls[status] ?? "bg-secondary";
  return (
    <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${c}`}>
      {label}
    </span>
  );
}

function ResponseBadge({ response }: { response: string }) {
  const { t } = useTranslation();
  const cls: Record<string, string> = {
    pending: "bg-secondary text-foreground",
    accepted: "bg-signal/20 text-signal",
    rejected: "bg-destructive/15 text-destructive",
  };
  const labels: Record<string, string> = {
    pending: t("owner.response_pending"),
    accepted: t("owner.response_accepted"),
    rejected: t("owner.response_rejected"),
  };
  const label = labels[response] ?? response;
  const c = cls[response] ?? "bg-secondary";
  return (
    <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${c}`}>
      {label}
    </span>
  );
}
