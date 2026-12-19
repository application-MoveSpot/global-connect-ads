import {
  FinalCta,
  PageHero,
  brandPrimaryCta,
  brandSecondaryCta,
} from "@/components/shared/BrandPage";
import { ArrowRight } from "lucide-react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { getPublicActiveCampaigns } from "@/lib/campaigns/rating.functions";
import { RouteError } from "@/components/app/RouteError";

export const Route = createFileRoute("/_public/campagnes")({
  head: () => ({
    meta: [
      { title: "Vos campagnes, vos résultats, en un coup d'œil — MoveSpot" },
      {
        name: "description",
        content:
          "Les campagnes qui roulent en ce moment sur MoveSpot. La prochaine peut être la vôtre.",
      },
      { property: "og:title", content: "Vos campagnes, vos résultats — MoveSpot" },
      {
        property: "og:description",
        content:
          "Les campagnes qui roulent en ce moment sur MoveSpot. La prochaine peut être la vôtre.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CampagnesPage,
  errorComponent: ({ error }: { error: Error }) => <RouteError error={error} />,
});

type Campaign = {
  id: string;
  spotName: string;
  location: string | null;
  impressionsPerDay: number | null;
  daysCount: number | null;
  startDate: string;
  endDate: string;
  vehicleType: string | null;
  format: string | null;
  zoneCount: number;
};

function CampagnesPage() {
  const { t } = useTranslation();
  const fetchCampaigns = useServerFn(getPublicActiveCampaigns);
  const { data, isLoading } = useQuery({
    queryKey: ["public-campaigns"],
    queryFn: () => fetchCampaigns(),
    staleTime: 5 * 60_000,
  });

  const campaigns: Campaign[] = data?.campaigns ?? [];

  return (
    <div className="min-h-screen bg-background">
      <PageHero
        eyebrow={t("campaigns.page.eyebrow")}
        title={t("campaigns.page.title")}
        subtitle={
          <>
            {t("campaigns.page.subtitle")}
            {campaigns.length > 0 && (
              <span>
                {" "}
                <strong className="text-foreground">{campaigns.length}</strong>{" "}
                {t(`campaigns.page.active_count_${campaigns.length > 1 ? "other" : "one"}`, {
                  count: campaigns.length,
                })}
              </span>
            )}
          </>
        }
      >
        <Link to="/advertiser/inscription" className={brandPrimaryCta}>
          {t("campaigns.page.start_cta")}
          <ArrowRight className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1" />
        </Link>
      </PageHero>
      <main className="mx-auto max-w-7xl px-5 py-20 sm:px-6 sm:py-28">
        {isLoading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="rounded-2xl border border-border bg-card p-6 animate-pulse">
                <div className="h-4 bg-muted rounded w-3/4 mb-3" />
                <div className="h-3 bg-muted rounded w-1/2 mb-2" />
                <div className="h-3 bg-muted rounded w-2/3" />
              </div>
            ))}
          </div>
        ) : campaigns.length === 0 ? (
          <div className="text-center py-20 text-muted-foreground">
            <div className="text-5xl mb-4">📭</div>
            <p className="text-lg font-semibold">{t("campaigns.page.empty_title")}</p>
            <p className="text-sm mt-2">{t("campaigns.page.empty_hint")}</p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {campaigns.map((c) => (
              <CampaignCard key={c.id} campaign={c} />
            ))}
          </div>
        )}
      </main>
      <FinalCta title={t("campaigns.page.join_title")} subtitle={t("campaigns.page.join_subtitle")}>
        <Link to="/advertiser/inscription" className={brandPrimaryCta}>
          {t("campaigns.page.join_advertiser")}
          <ArrowRight className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1" />
        </Link>
        <Link to="/owner/inscription" className={brandSecondaryCta}>
          {t("campaigns.page.join_owner")}
          <ArrowRight className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1" />
        </Link>
      </FinalCta>
    </div>
  );
}

function CampaignCard({ campaign: c }: { campaign: Campaign }) {
  const { t, i18n } = useTranslation();
  const totalImpressions = (c.impressionsPerDay ?? 0) * (c.daysCount ?? 1);
  const endDate = new Date(c.endDate);
  const today = new Date();
  const daysLeft = Math.ceil((endDate.getTime() - today.getTime()) / 86400000);
  const vehicleLabel = c.vehicleType
    ? t(`campaigns.vehicle.${c.vehicleType}`, { defaultValue: `🚗 ${c.vehicleType}` })
    : t("campaigns.card.vehicle_fallback");

  return (
    <div className="flex flex-col items-center gap-3 rounded-3xl border border-border bg-card p-6 text-center transition hover:border-primary/40">
      <div className="flex flex-col items-center gap-2">
        <h3 className="font-semibold text-base leading-tight">{c.spotName}</h3>
        <span className="text-xs bg-signal/10 text-signal border border-signal/30 rounded-full px-2 py-0.5 shrink-0 font-medium">
          {t("campaigns.card.active_badge")}
        </span>
      </div>

      {c.location && (
        <p className="flex items-center justify-center gap-1 text-xs text-muted-foreground">
          <span>📍</span> {c.location}
        </p>
      )}

      <div className="flex flex-wrap justify-center gap-2">
        <span className="text-xs bg-secondary rounded-full px-2 py-0.5">{vehicleLabel}</span>
        {c.zoneCount > 0 && (
          <span className="text-xs bg-secondary rounded-full px-2 py-0.5">
            {t(`campaigns.card.zones_${c.zoneCount > 1 ? "other" : "one"}`, { count: c.zoneCount })}
          </span>
        )}
      </div>

      <div className="mt-1 grid w-full grid-cols-2 gap-2">
        {totalImpressions > 0 && (
          <div className="rounded-lg bg-muted/40 p-2 text-center">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wide">
              {t("campaigns.card.impressions_label")}
            </p>
            <p className="font-bold text-sm">{totalImpressions.toLocaleString(i18n.language)}</p>
          </div>
        )}
        {daysLeft > 0 && (
          <div className="rounded-lg bg-muted/40 p-2 text-center">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wide">
              {t("campaigns.card.days_left_label")}
            </p>
            <p className="font-bold text-sm">{daysLeft}</p>
          </div>
        )}
      </div>

      <p className="text-xs text-muted-foreground mt-auto">
        {new Date(c.startDate).toLocaleDateString(i18n.language, {
          day: "numeric",
          month: "short",
        })}
        {" – "}
        {new Date(c.endDate).toLocaleDateString(i18n.language, {
          day: "numeric",
          month: "short",
          year: "numeric",
        })}
      </p>
    </div>
  );
}
