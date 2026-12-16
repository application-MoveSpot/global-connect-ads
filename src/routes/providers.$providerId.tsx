import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, lazy, Suspense } from "react";
import { supabase } from "@/integrations/supabase/client";
import { getOrRefreshSession } from "@/integrations/supabase/session";
import { LogoLink } from "@/components/app/LogoLink";
import { PROVIDER_SERVICES, providerServiceLabel } from "@/lib/providers/provider-services";
import { getProviderPublicMeta } from "@/lib/providers/provider-public.functions";
import { detectContact } from "@/lib/moderation/contact-detection";
import { RouteError } from "@/components/app/RouteError";
import { useTranslation } from "react-i18next";
import { PublicFooter } from "@/components/shared/PublicFooter";

const BriefIntentAssistant = lazy(() =>
  import("@/components/advertiser/BriefIntentAssistant").then((m) => ({
    default: m.BriefIntentAssistant,
  })),
);

const VIDEO_EXTENSIONS = new Set(["mp4", "webm", "mov", "avi", "mkv"]);
function isVideoUrl(url: string) {
  const ext = url.split("?")[0].split(".").pop()?.toLowerCase() ?? "";
  return VIDEO_EXTENSIONS.has(ext);
}

export const Route = createFileRoute("/providers/$providerId")({
  loader: async ({ params }: { params: { providerId: string } }) =>
    getProviderPublicMeta({ data: { providerId: params.providerId } }).catch(() => null),
  head: ({
    params,
    loaderData,
  }: {
    params: { providerId: string };
    loaderData: { name?: string; description?: string } | null;
  }) => {
    const url = `https://move-spot.com/providers/${params.providerId}`;
    const name = loaderData?.name ?? "Prestataire";
    const title = `${name} — Prestataire habillage véhicule | MoveSpot`;
    const description =
      loaderData?.description ??
      "Prestataire MoveSpot — covering, habillage véhicule, supports publicitaires.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:url", content: url },
        { property: "og:type", content: "profile" },
        { name: "twitter:card", content: "summary" },
      ],
      links: [{ rel: "canonical", href: url }],
    };
  },
  component: ProviderDetailPage,
  errorComponent: ({ error }: { error: Error }) => <RouteError error={error} />,
});

type Provider = {
  user_id: string;
  company: string;
  full_name: string;
  website: string | null;
  description: string;
  coverage_areas: string[];
  portfolio_urls: string[];
  pricing_info: string | null;
  logo_url: string | null;
  services: string[];
};

function ProviderDetailPage() {
  const { t } = useTranslation();
  const { providerId } = Route.useParams();
  const navigate = useNavigate();
  const [provider, setProvider] = useState<Provider | null>(null);
  const [portfolioSigned, setPortfolioSigned] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [authed, setAuthed] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [sent, setSent] = useState(false);

  const [vehicleType, setVehicleType] = useState("");
  const [format, setFormat] = useState("");
  const [quantity, setQuantity] = useState("");
  const [deadline, setDeadline] = useState("");
  const [zone, setZone] = useState("");
  const [message, setMessage] = useState("");
  const [serviceType, setServiceType] = useState("");
  const [briefSessionId, setBriefSessionId] = useState<string | undefined>(undefined);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    (async () => {
      const [{ data: p }, authSession] = await Promise.all([
        supabase
          .from("public_provider_profiles")
          .select(
            "user_id, company, full_name, website, description, coverage_areas, portfolio_urls, pricing_info, logo_url, services",
          )
          .eq("user_id", providerId)
          .maybeSingle(),
        getOrRefreshSession(),
      ]);
      const prov = p as Provider | null;
      setProvider(prov);
      setAuthed(!!authSession);
      if (prov) {
        const defaultService = prov.services?.[0] ?? "covering_vehicule";
        setServiceType(defaultService);
      }
      if (prov && prov.portfolio_urls?.length) {
        const paths = prov.portfolio_urls.filter((u) => !/^https?:\/\//i.test(u));
        const fullUrls = prov.portfolio_urls.filter((u) => /^https?:\/\//i.test(u));
        let signed: string[] = [];
        if (paths.length) {
          const { data } = await supabase.storage
            .from("provider-portfolio")
            .createSignedUrls(paths, 900); // 15 min — renewed before expiry by the timer below
          signed = (data ?? []).map((d) => d.signedUrl).filter(Boolean) as string[];
        }
        setPortfolioSigned([...fullUrls, ...signed]);
      }
      setLoading(false);
    })();
  }, [providerId]);

  // Refresh portfolio signed URLs before the 1-hour Supabase expiry
  useEffect(() => {
    if (!provider?.portfolio_urls?.length) return;
    const paths = provider.portfolio_urls.filter((u) => !/^https?:\/\//i.test(u));
    const fullUrls = provider.portfolio_urls.filter((u) => /^https?:\/\//i.test(u));
    if (!paths.length) return;
    let alive = true;
    const timer = setInterval(
      async () => {
        const { data } = await supabase.storage
          .from("provider-portfolio")
          .createSignedUrls(paths, 900);
        if (!alive || !data) return;
        const signed = data.map((d) => d.signedUrl).filter(Boolean) as string[];
        setPortfolioSigned([...fullUrls, ...signed]);
      },
      12 * 60 * 1000, // renew every 12 min (URLs expire in 15 min)
    );
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [provider]);

  const submitQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const session = await getOrRefreshSession();
    if (!session) {
      navigate({ to: "/advertiser/inscription" });
      return;
    }
    if (message.trim().length < 20) {
      setError(t("providers.detail.error.short_message"));
      return;
    }
    const contactHit = detectContact(message);
    if (contactHit) {
      setError(t("providers.detail.error.contact_detected"));
      return;
    }
    setSubmitting(true);
    const { error: insErr } = await supabase.from("service_quotes").insert({
      advertiser_id: session.user.id,
      provider_id: providerId,
      service_type: serviceType || "covering_vehicule",
      vehicle_type: vehicleType || null,
      format: format || null,
      quantity: quantity ? Number(quantity) : null,
      deadline: deadline || null,
      zone: zone || null,
      message,
      ai_brief_id: briefSessionId ?? null,
    });
    setSubmitting(false);
    if (insErr) {
      setError(insErr.message);
      return;
    }
    setSent(true);
    setShowForm(false);
  };

  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center text-muted-foreground">
        {t("common.loading")}
      </div>
    );
  if (!provider)
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3">
        <p className="text-muted-foreground">{t("providers.detail.not_found")}</p>
        <Link to="/providers" className="text-primary hover:underline">
          {t("providers.detail.back")}
        </Link>
      </div>
    );

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 bg-header text-header-foreground border-b border-header-border backdrop-blur-sm light-band">
        <div className="max-w-4xl mx-auto px-4 h-16 sm:h-20 flex items-center justify-between gap-4">
          <LogoLink />
          <Link to="/providers" className="text-sm text-header-muted hover:text-header-foreground">
            {t("providers.detail.back")}
          </Link>
        </div>
      </header>
      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex flex-col items-center text-center gap-4 mb-6">
          {provider.logo_url ? (
            <img
              src={provider.logo_url}
              alt={provider.company}
              className="w-20 h-20 rounded-2xl object-cover"
            />
          ) : (
            <div className="w-20 h-20 rounded-2xl bg-primary/15 text-primary text-2xl font-bold flex items-center justify-center">
              {provider.company.charAt(0).toUpperCase()}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <h1 className="font-display text-3xl font-bold">{provider.company}</h1>
            <p className="text-sm text-muted-foreground">
              {t("common.contact_label")} {provider.full_name}
            </p>
            {provider.website && (
              <a
                href={provider.website}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-primary hover:underline"
              >
                {provider.website}
              </a>
            )}
            {provider.services && provider.services.length > 0 && (
              <div className="flex flex-wrap justify-center gap-1 mt-2">
                {provider.services.map((s) => (
                  <span
                    key={s}
                    className="text-xs bg-primary/15 text-primary font-medium px-2 py-0.5 rounded-full"
                  >
                    {providerServiceLabel(s)}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        <section className="rounded-2xl border border-border bg-card p-6 mb-4 space-y-3">
          <h2 className="text-center font-semibold">{t("providers.detail.about")}</h2>
          <p className="text-sm whitespace-pre-wrap">{provider.description}</p>
          {provider.coverage_areas.length > 0 && (
            <div>
              <div className="text-xs font-semibold uppercase text-muted-foreground mb-1">
                {t("providers.detail.coverage_areas")}
              </div>
              <div className="flex flex-wrap gap-1">
                {provider.coverage_areas.map((z) => (
                  <span key={z} className="text-xs bg-secondary px-2 py-0.5 rounded-full">
                    {z}
                  </span>
                ))}
              </div>
            </div>
          )}
          {provider.pricing_info && (
            <div>
              <div className="text-xs font-semibold uppercase text-muted-foreground mb-1">
                {t("providers.detail.pricing")}
              </div>
              <p className="text-sm whitespace-pre-wrap">{provider.pricing_info}</p>
            </div>
          )}
        </section>

        {portfolioSigned.length > 0 && (
          <section className="rounded-2xl border border-border bg-card p-6 mb-4">
            <h2 className="text-center font-semibold mb-3">{t("providers.detail.portfolio")}</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {portfolioSigned.map((u) => (
                <a
                  key={u}
                  href={u}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block aspect-square rounded-lg overflow-hidden border border-border bg-secondary hover:opacity-90"
                >
                  {isVideoUrl(u) ? (
                    <video src={u} className="w-full h-full object-cover" muted playsInline loop />
                  ) : (
                    <img
                      src={u}
                      alt="Portfolio"
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  )}
                </a>
              ))}
            </div>
          </section>
        )}

        {sent ? (
          <div className="rounded-2xl border border-signal/40 bg-signal/10 p-6 text-sm">
            {t("providers.detail.request_sent", { company: provider.company })}{" "}
            <Link to="/advertiser" className="text-primary font-semibold hover:underline">
              {t("providers.detail.see_requests")}
            </Link>
          </div>
        ) : showForm ? (
          <form
            onSubmit={submitQuote}
            className="rounded-2xl border border-border bg-card p-6 space-y-4"
          >
            <h2 className="text-center font-semibold">{t("providers.detail.quote_title")}</h2>
            {provider.services && provider.services.length > 1 && (
              <Field label={t("providers.detail.service_type")}>
                <div className="flex flex-wrap gap-2">
                  {PROVIDER_SERVICES.filter((s) => provider.services.includes(s.key)).map((s) => (
                    <button
                      key={s.key}
                      type="button"
                      onClick={() => setServiceType(s.key)}
                      className={`rounded-full px-4 py-1.5 text-sm font-medium transition border ${
                        serviceType === s.key
                          ? "bg-primary text-primary-foreground border-primary"
                          : "border-border hover:bg-secondary"
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </Field>
            )}
            <div className="grid sm:grid-cols-2 gap-3">
              <Input
                label={t("providers.detail.vehicle_type")}
                value={vehicleType}
                onChange={setVehicleType}
                placeholder="Ex. Food truck, van"
              />
              <Input
                label={t("providers.detail.format_label")}
                value={format}
                onChange={setFormat}
                placeholder="Total / demi-covering, stickers…"
              />
              <Input
                label={t("providers.detail.quantity")}
                type="number"
                value={quantity}
                onChange={setQuantity}
                placeholder="Nombre de véhicules"
              />
              <Input
                label={t("providers.detail.deadline")}
                type="date"
                value={deadline}
                onChange={setDeadline}
              />
              <div className="sm:col-span-2">
                <Input label={t("providers.detail.zone")} value={zone} onChange={setZone} />
              </div>
            </div>
            <Field label={t("providers.detail.need_detail")}>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
                maxLength={2000}
                rows={5}
                className="w-full rounded-lg border border-border bg-background px-3 py-2"
                placeholder="Visuel disponible, contraintes, références…"
              />
              {detectContact(message) && (
                <div className="mt-2 rounded-lg border border-destructive/50 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                  {t("providers.detail.contact_detected")}
                </div>
              )}
              <Suspense fallback={null}>
                <BriefIntentAssistant
                  serviceType={serviceType}
                  vehicleType={vehicleType || undefined}
                  onResult={(text) => setMessage(text)}
                  onBriefSessionCreated={(id) => setBriefSessionId(id)}
                />
              </Suspense>
            </Field>
            {error && (
              <div className="rounded-lg bg-destructive/15 border border-destructive/40 p-3 text-sm text-destructive">
                {error}
              </div>
            )}
            <div className="rounded-lg border border-amber-400/50 bg-amber-50 dark:bg-amber-950/30 px-4 py-3 text-xs text-amber-800 dark:text-amber-300">
              {t("providers.detail.off_platform_warning")}
            </div>
            <div className="flex gap-2">
              <button
                disabled={submitting}
                className="rounded-full bg-primary text-primary-foreground px-6 py-2.5 font-semibold hover:bg-primary/90 disabled:opacity-50"
              >
                {submitting ? t("common.sending") : t("providers.detail.send_request_btn")}
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-full border border-border px-6 py-2.5 hover:bg-secondary"
              >
                {t("common.cancel")}
              </button>
            </div>
          </form>
        ) : (
          <button
            onClick={() => {
              if (!authed) navigate({ to: "/advertiser/inscription" });
              else setShowForm(true);
            }}
            className="w-full rounded-full bg-primary text-primary-foreground py-3 font-semibold hover:bg-primary/90"
          >
            {t("providers.detail.request_quote_btn")}
          </button>
        )}
      </main>
      <PublicFooter />
    </div>
  );
}

function Input({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
}) {
  return (
    <Field label={label}>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
      />
    </Field>
  );
}
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-medium mb-1">{label}</label>
      {children}
    </div>
  );
}
