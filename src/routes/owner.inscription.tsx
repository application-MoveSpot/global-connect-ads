import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { getOrRefreshSession } from "@/integrations/supabase/session";
import { withAuthRetry } from "@/lib/auth/auth-retry";
import { generateOwnerInscriptionSuggestion } from "@/lib/ai/owner-inscription-assistant.functions";
import { isValidPhone, normalizePhoneForMarket } from "@/lib/phone";
import { useMarket } from "@/lib/market";
import { track } from "@/lib/analytics/track";
import { Eye, EyeOff } from "lucide-react";
import { HoneypotField } from "@/components/app/HoneypotField";
import { SiretField, type SiretCheck } from "@/components/shared/SiretField";
import { AiAssistantPanel } from "@/components/shared/AiAssistantPanel";
import { RouteError } from "@/components/app/RouteError";

export const Route = createFileRoute("/owner/inscription")({
  validateSearch: (search: Record<string, unknown>) => ({
    ref: typeof search.ref === "string" ? search.ref : "",
  }),
  head: () => ({
    meta: [
      { name: "description", content: "Créez votre compte propriétaire MoveSpot et inscrivez vos véhicules." },
      { property: "og:title", content: "Inscription propriétaire — MoveSpot" },
      { property: "og:description", content: "Créez votre compte propriétaire MoveSpot et inscrivez vos véhicules." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Inscription propriétaire — MoveSpot" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: InscriptionPage,
  errorComponent: ({ error }: { error: Error }) => <RouteError error={error} />,
});

function InscriptionPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { ref: refParam } = Route.useSearch();
  const [market] = useMarket();
  const [mode, setMode] = useState<"signup" | "signin">("signup");
  const [step, setStep] = useState<"auth" | "profile">("auth");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [company, setCompany] = useState("");
  const [city, setCity] = useState("");
  const [bio, setBio] = useState("");
  const [siret, setSiret] = useState<SiretCheck>({
    siret: "",
    denomination: null,
    verified: false,
  });
  const [isParticulier, setIsParticulier] = useState(false);
  const [acceptedCGU, setAcceptedCGU] = useState(false);
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);
  const [acceptedAge, setAcceptedAge] = useState(false);
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [euCountry, setEuCountry] = useState<"FR" | "BE" | "LU" | "DE">("FR");
  const [referralCode, setReferralCode] = useState(() => refParam.trim().toUpperCase());
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [sessionEmail, setSessionEmail] = useState<string | null>(null);
  const [honeypot, setHoneypot] = useState("");
  const [aiPanelOpen, setAiPanelOpen] = useState(false);
  const [aiContext, setAiContext] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");
  const [aiSessionExpired, setAiSessionExpired] = useState(false);
  const [aiFilled, setAiFilled] = useState<string[]>([]);
  const callOwnerAi = useServerFn(generateOwnerInscriptionSuggestion);

  useEffect(() => {
    (async () => {
      const session = await getOrRefreshSession();
      if (session) {
        const { data: existing } = await supabase
          .from("owner_profiles")
          .select("id")
          .eq("user_id", session.user.id)
          .maybeSingle();
        if (existing) {
          navigate({ to: "/owner" });
        } else {
          setSessionEmail(session.user.email ?? null);
          setStep("profile");
        }
      }
    })();
  }, [navigate]);

  const handleOwnerAiGenerate = async () => {
    setAiError("");
    setAiLoading(true);
    setAiSessionExpired(false);
    try {
      const session = await getOrRefreshSession();
      if (!session) {
        setAiSessionExpired(true);
        return;
      }
      const res = await callOwnerAi({
        data: { ownerContext: aiContext, _auth: session.access_token },
      });
      if (!res.ok) {
        if (res.code === "UNAUTHORIZED") {
          setAiSessionExpired(true);
          return;
        }
        setAiError(res.message);
        return;
      }
      const filled: string[] = [];
      if (res.suggestion.fullName) {
        setFullName(res.suggestion.fullName);
        filled.push(t("owner.inscription.name_label").replace(" *", ""));
      }
      if (res.suggestion.city) {
        setCity(res.suggestion.city);
        filled.push(t("owner.inscription.city_label"));
      }
      if (res.suggestion.bio) {
        setBio(res.suggestion.bio);
        filled.push(t("owner.inscription.bio_label"));
      }
      if (filled.length === 0) {
        setAiError(
          "L'IA n'a pas trouvé de nom ni de ville dans votre texte. Décrivez-vous avec votre prénom, votre ville et votre activité de chauffeur.",
        );
      } else {
        setAiFilled(filled);
        setAiPanelOpen(false);
      }
    } catch {
      setAiError(t("owner.inscription.ai_generate_error"));
    } finally {
      setAiLoading(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setSessionEmail(null);
    setStep("auth");
    setMode("signup");
    setError("");
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    if (honeypot) {
      setLoading(false);
      return;
    }
    if (mode === "signup") {
      const {
        data: signUpData,
        error,
        wasServiceError,
      } = await withAuthRetry(() =>
        supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/owner/inscription` },
        }),
      );
      if (error) {
        setError(
          wasServiceError
            ? t("auth.error_service_unavailable")
            : (error.message ?? t("auth.error_network")),
        );
        setLoading(false);
        return;
      }
      if (
        signUpData.user &&
        signUpData.user.identities &&
        signUpData.user.identities.length === 0
      ) {
        setMode("signin");
        setError(t("owner.inscription.error_email_exists"));
        setLoading(false);
        return;
      }
      if (!signUpData.session) {
        setMode("signin");
        setError(t("owner.inscription.error_confirm_email"));
        setLoading(false);
        return;
      }
      setSessionEmail(signUpData.session.user.email ?? null);
    } else {
      const {
        data: signInData,
        error,
        wasServiceError,
      } = await withAuthRetry(() => supabase.auth.signInWithPassword({ email, password }));
      if (error) {
        setError(
          wasServiceError
            ? t("auth.error_service_unavailable")
            : error.message === "Invalid login credentials"
              ? t("owner.inscription.error_invalid_credentials")
              : (error.message ?? t("auth.error_network")),
        );
        setLoading(false);
        return;
      }
      setSessionEmail(signInData?.session?.user.email ?? null);
      if (signInData?.session) {
        const { data: existing } = await supabase
          .from("owner_profiles")
          .select("id")
          .eq("user_id", signInData.session.user.id)
          .maybeSingle();
        if (existing) {
          navigate({ to: "/owner" });
          setLoading(false);
          return;
        }
      }
    }
    setStep("profile");
    setLoading(false);
  };

  const handleProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!acceptedCGU) {
      setError(t("owner.inscription.error_cgu"));
      return;
    }
    if (!acceptedPrivacy) {
      setError(t("owner.inscription.error_privacy"));
      return;
    }
    if (!acceptedAge) {
      setError(t("owner.inscription.error_age"));
      return;
    }
    if (!isParticulier && !siret.verified) {
      setError(t("owner.inscription.error_siret"));
      return;
    }
    if (phone && !isValidPhone(phone, market)) {
      setError(t(market === "US" ? "common.phone_invalid_us" : "common.phone_invalid"));
      return;
    }
    setLoading(true);
    const session = await getOrRefreshSession();
    if (!session) {
      setError(t("owner.inscription.error_session"));
      setLoading(false);
      return;
    }
    const CGU_VERSION = "2026-11";
    const now = new Date().toISOString();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase.from("owner_profiles") as any).upsert(
      {
        user_id: session.user.id,
        full_name: fullName,
        phone: phone ? (normalizePhoneForMarket(phone, market) ?? null) : null,
        company: isParticulier ? null : company || siret.denomination,
        city: city || null,
        bio: bio || null,
        siret: isParticulier ? null : siret.siret || null,
        siret_denomination: isParticulier ? null : siret.denomination,
        siret_verified_at: isParticulier ? null : now,
        country_code: euCountry,
        terms_accepted_at: now,
        terms_version: CGU_VERSION,
        privacy_accepted_at: now,
        privacy_version: CGU_VERSION,
        marketing_consent: marketingConsent,
        marketing_consent_at: marketingConsent ? now : null,
      },
      { onConflict: "user_id" },
    );
    if (error) {
      setError((error as { message?: string }).message ?? "Erreur");
      setLoading(false);
      return;
    }
    // Si un code de parrainage a été saisi, créer l'entrée dans referrals
    if (referralCode.trim()) {
      const code = referralCode.trim().toUpperCase();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data: referrer } = await (supabase.from("owner_profiles") as any)
        .select("user_id")
        .eq("referral_code", code)
        .neq("user_id", session.user.id)
        .maybeSingle();
      if (referrer) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        await (supabase as any).from("referrals").insert({
          referrer_id: (referrer as { user_id: string }).user_id,
          referee_id: session.user.id,
          status: "pending",
        });
      }
    }
    void track("signup_completed", { role: "owner" });
    navigate({ to: "/owner/vehicules/nouveau" });
  };

  const steps = [
    t("owner.inscription.step_account"),
    t("owner.inscription.step_profile"),
    t("owner.inscription.step_vehicle"),
  ];
  const currentStep = step === "auth" ? 0 : 1;

  return (
    <div className="min-h-screen bg-background p-4 flex items-center justify-center">
      <div className="w-full max-w-md rounded-3xl border border-border bg-card p-6 text-left shadow-elevated sm:p-8">
        <Link
          to="/commencer"
          className="text-xs uppercase tracking-widest text-muted-foreground hover:text-foreground"
        >
          {t("owner.inscription.back")}
        </Link>

        {/* Step progress indicator */}
        <div className="flex items-center gap-0 mt-5 mb-6">
          {steps.map((label, i) => (
            <div key={label} className="flex items-center flex-1 last:flex-none">
              <div className="flex flex-col items-center gap-1">
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition ${
                    i < currentStep
                      ? "bg-primary text-primary-foreground"
                      : i === currentStep
                        ? "bg-primary text-primary-foreground ring-4 ring-primary/20"
                        : "bg-muted text-muted-foreground"
                  }`}
                >
                  {i < currentStep ? "✓" : i + 1}
                </div>
                <span
                  className={`text-[10px] font-medium whitespace-nowrap ${i === currentStep ? "text-foreground" : "text-muted-foreground"}`}
                >
                  {label}
                </span>
              </div>
              {i < steps.length - 1 && (
                <div
                  className={`flex-1 h-0.5 mb-4 mx-1 transition ${i < currentStep ? "bg-primary" : "bg-border"}`}
                />
              )}
            </div>
          ))}
        </div>

        {step === "auth" ? (
          <>
            <h1 className="text-center mt-5 mb-2 font-display text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
              {mode === "signup"
                ? t("owner.inscription.title_signup")
                : t("owner.inscription.title_signin")}
            </h1>
            <p className="text-center text-sm text-muted-foreground mb-6">
              {mode === "signup"
                ? t("owner.inscription.desc_signup")
                : t("owner.inscription.desc_signin")}
            </p>
            <form onSubmit={handleAuth} className="space-y-4">
              <HoneypotField value={honeypot} onChange={setHoneypot} />
              <Input
                label={t("auth.email")}
                type="email"
                value={email}
                onChange={setEmail}
                required
              />
              <div>
                <Input
                  label={t("auth.password")}
                  type="password"
                  value={password}
                  onChange={setPassword}
                  required
                  minLength={6}
                />
                {mode === "signin" && (
                  <div className="mt-2 text-right">
                    <Link
                      to="/reset-password"
                      className="text-xs text-muted-foreground hover:text-foreground underline"
                    >
                      {t("auth.forgot_password")}
                    </Link>
                  </div>
                )}
              </div>
              {error && <Err msg={error} />}
              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-14 rounded-full bg-primary text-primary-foreground px-6 py-3.5 text-base font-bold shadow-orange-glow hover:bg-primary/90 transition disabled:opacity-60 disabled:shadow-none"
              >
                {loading
                  ? "..."
                  : mode === "signup"
                    ? t("auth.submit_signup")
                    : t("auth.submit_signin")}
              </button>
            </form>
            <button
              onClick={() => {
                setMode(mode === "signup" ? "signin" : "signup");
                setError("");
              }}
              className="w-full text-sm text-muted-foreground hover:text-foreground mt-4"
            >
              {mode === "signup"
                ? t("auth.switch_to_signin")
                : t("owner.inscription.switch_to_signup")}
            </button>
          </>
        ) : (
          <>
            <h1 className="text-center mt-5 mb-2 font-display text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
              {t("owner.inscription.profile_title")}
            </h1>
            {sessionEmail && (
              <div className="mb-4 rounded-lg border border-border bg-secondary/50 p-3 text-xs text-muted-foreground">
                {t("owner.inscription.signed_in_as")}{" "}
                <strong className="text-foreground">{sessionEmail}</strong> —{" "}
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="underline hover:text-foreground"
                >
                  {t("owner.inscription.sign_out_link")}
                </button>
              </div>
            )}
            <p className="text-center text-sm text-muted-foreground mb-6">
              {t("owner.inscription.profile_desc")}
            </p>
            {/* Pays cible */}
            <div className="mb-4">
              <p className="text-sm font-medium mb-2">{t("owner.inscription.label_country")}</p>
              <div className="flex flex-wrap gap-2">
                {(["FR", "BE", "LU", "DE"] as const).map((code) => {
                  const labels: Record<string, string> = {
                    FR: "France",
                    BE: "Belgique",
                    LU: "Luxembourg",
                    DE: "Allemagne",
                  };
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setEuCountry(code)}
                      className={`flex-1 min-w-[7rem] rounded-xl border-2 py-2 text-sm font-medium transition-all ${
                        euCountry === code
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border bg-card hover:bg-secondary"
                      }`}
                    >
                      {labels[code]}
                    </button>
                  );
                })}
              </div>
            </div>
            {/* Toggle particulier / professionnel */}
            <div className="flex rounded-lg border border-border overflow-hidden mb-4">
              <button
                type="button"
                onClick={() => {
                  setIsParticulier(true);
                  setSiret({ siret: "", denomination: null, verified: false });
                  setCompany("");
                }}
                className={`flex-1 py-2.5 text-sm font-medium transition ${isParticulier ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:text-foreground"}`}
              >
                {t("owner.inscription.tab_particulier")}
              </button>
              <button
                type="button"
                onClick={() => setIsParticulier(false)}
                className={`flex-1 py-2.5 text-sm font-medium transition ${!isParticulier ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:text-foreground"}`}
              >
                {t("owner.inscription.tab_professionnel")}
              </button>
            </div>
            {isParticulier && (
              <div
                className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-200 mb-6"
                dangerouslySetInnerHTML={{
                  __html: t("owner.inscription.particulier_warning"),
                }}
              />
            )}
            <AiAssistantPanel
              variant="inline"
              open={aiPanelOpen}
              onOpenChange={setAiPanelOpen}
              title={t("owner.inscription.ai_panel_title")}
              description={t("owner.inscription.ai_panel_desc")}
              placeholder={t("owner.inscription.ai_placeholder")}
              context={aiContext}
              onContextChange={setAiContext}
              onGenerate={handleOwnerAiGenerate}
              loading={aiLoading}
              error={aiError}
              sessionExpired={aiSessionExpired}
              sessionExpiredHref="/owner/inscription?mode=signin"
              generateLabel={t("owner.inscription.ai_generate")}
              generateLoadingLabel={t("owner.inscription.ai_generating")}
              filledMessage={
                aiFilled.length > 0
                  ? t("owner.inscription.ai_filled", { fields: aiFilled.join(", ") })
                  : undefined
              }
            />
            <form onSubmit={handleProfile} className="space-y-4">
              <Input
                label={t("owner.inscription.name_label")}
                value={fullName}
                onChange={setFullName}
                required
                maxLength={150}
              />
              {!isParticulier && (
                <>
                  <SiretField
                    value={siret}
                    onChange={(v) => {
                      setSiret(v);
                      if (v.verified) setError("");
                    }}
                  />
                  {/* Nom commercial uniquement pour les sociétés (pas les EI) */}
                  {siret.verified && !siret.isIndividual && (
                    <Input
                      label={t("owner.inscription.company_label")}
                      value={company}
                      onChange={setCompany}
                      maxLength={200}
                    />
                  )}
                </>
              )}
              <Input
                label={t("owner.inscription.phone_label")}
                value={phone}
                onChange={setPhone}
                type="tel"
                placeholder={market === "US" ? "(555) 123-4567" : "06 12 34 56 78"}
                maxLength={30}
              />
              <Input label={t("owner.inscription.city_label")} value={city} onChange={setCity} maxLength={100} />
              <div>
                <label className="block text-sm font-medium mb-1.5">
                  {t("owner.inscription.bio_label")}
                </label>
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  rows={3}
                  maxLength={300}
                  className="w-full rounded-lg bg-input border border-border px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5">
                  {t("owner.inscription.referral_code_label")}{" "}
                  <span className="text-xs font-normal text-muted-foreground">
                    ({t("common.optional")})
                  </span>
                </label>
                <input
                  type="text"
                  value={referralCode}
                  onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                  placeholder="MS-XXXXX"
                  maxLength={8}
                  className="w-full rounded-lg bg-input border border-border px-4 py-2.5 text-sm font-mono tracking-widest focus:outline-none focus:ring-2 focus:ring-ring uppercase"
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  {t("owner.inscription.referral_code_hint")}
                </p>
              </div>
              <label className="flex items-start gap-2 text-xs text-muted-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptedAge}
                  onChange={(e) => setAcceptedAge(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-border"
                />
                <span>{t("owner.inscription.age_confirm")}</span>
              </label>

              <label className="flex items-start gap-2 text-xs text-muted-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptedCGU}
                  onChange={(e) => setAcceptedCGU(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-border"
                />
                <span>
                  {t("owner.inscription.cgu_accept")}{" "}
                  <a href="/cgu" className="underline hover:text-foreground">
                    {t("owner.inscription.cgu_link_label")}
                  </a>
                </span>
              </label>

              <label className="flex items-start gap-2 text-xs text-muted-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptedPrivacy}
                  onChange={(e) => setAcceptedPrivacy(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-border"
                />
                <span>
                  {t("owner.inscription.privacy_accept")}{" "}
                  <a href="/confidentialite" className="underline hover:text-foreground">
                    {t("owner.inscription.privacy_link_label")}
                  </a>
                </span>
              </label>

              <label className="flex items-start gap-2 text-xs text-muted-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={marketingConsent}
                  onChange={(e) => setMarketingConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-border"
                />
                <span>{t("owner.inscription.marketing_consent")}</span>
              </label>

              {error && <Err msg={error} />}
              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-14 rounded-full bg-primary text-primary-foreground px-6 py-3.5 text-base font-bold shadow-orange-glow hover:bg-primary/90 transition disabled:opacity-60 disabled:shadow-none"
              >
                {loading ? "..." : t("owner.inscription.submit_continue")}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

function Input({
  label,
  value,
  onChange,
  type = "text",
  required,
  minLength,
  maxLength,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  placeholder?: string;
}) {
  const [show, setShow] = useState(false);
  const isPassword = type === "password";
  return (
    <div>
      <label className="block text-sm font-medium mb-1.5">{label}</label>
      <div className={isPassword ? "relative" : undefined}>
        <input
          type={isPassword ? (show ? "text" : "password") : type}
          required={required}
          minLength={minLength}
          maxLength={maxLength}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`w-full rounded-lg bg-input border border-border px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring${isPassword ? " pr-11" : ""}`}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground hover:text-foreground"
            aria-label={show ? "Masquer le mot de passe" : "Afficher le mot de passe"}
          >
            {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        )}
      </div>
    </div>
  );
}

function Err({ msg }: { msg: string }) {
  return (
    <div className="rounded-lg bg-destructive/15 border border-destructive/40 p-3 text-sm text-destructive">
      {msg}
    </div>
  );
}
