import { createFileRoute, useNavigate, Link, useSearch } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { getOrRefreshSession } from "@/integrations/supabase/session";
import { withAuthRetry } from "@/lib/auth/auth-retry";
import { isValidPhone, normalizePhoneForMarket } from "@/lib/phone";
import { useMarket } from "@/lib/market";
import { track } from "@/lib/analytics/track";
import { firePixelEvent } from "@/lib/analytics/pixels";
import { htmlEscape } from "@/lib/security/csp";
import { SignedInBanner } from "@/components/app/SignedInBanner";
import { HoneypotField } from "@/components/app/HoneypotField";
import { SiretField, type SiretCheck } from "@/components/shared/SiretField";
import { RouteError } from "@/components/app/RouteError";
import { resolveReferralCode } from "@/lib/commercial/commercial.functions";
import { safeInternalPath } from "@/lib/security/safe-return-url";
import {
  resolveAdvertiserInviteCode,
  linkAdvertiserReferral,
} from "@/lib/referral/advertiser-referral.functions";
import { sendAdvertiserWelcomeEmail } from "@/lib/email/email.functions";
import { AiAssistantPanel } from "@/components/shared/AiAssistantPanel";
import { generateAdvertiserInscriptionSuggestion } from "@/lib/ai/advertiser-inscription-assistant.functions";
import { useTranslation } from "react-i18next";
import { Eye, EyeOff } from "lucide-react";

type Search = { redirect?: string; ref?: string; invite?: string; mode?: "signin" | "signup" };

export const Route = createFileRoute("/advertiser/inscription")({
  head: () => ({
    meta: [
      {
        name: "description",
        content: "Créez votre compte annonceur MoveSpot pour lancer vos campagnes publicitaires.",
      },
      { property: "og:title", content: "Inscription annonceur — MoveSpot" },
      {
        property: "og:description",
        content: "Créez votre compte annonceur MoveSpot pour lancer vos campagnes publicitaires.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Inscription annonceur — MoveSpot" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  validateSearch: (s: Record<string, unknown>): Search => ({
    // Uniquement un chemin interne : jamais une adresse externe.
    redirect: safeInternalPath(s.redirect),
    ref: typeof s.ref === "string" ? s.ref.toUpperCase() : undefined,
    invite: typeof s.invite === "string" ? s.invite.toUpperCase() : undefined,
    mode: s.mode === "signin" || s.mode === "signup" ? s.mode : undefined,
  }),
  component: AnnonceurInscription,
  errorComponent: ({ error }: { error: Error }) => <RouteError error={error} />,
});

type AccountType = "business" | "individual";

function AnnonceurInscription() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [market] = useMarket();
  const { redirect, ref, invite, mode: modeParam } = useSearch({ from: "/advertiser/inscription" });
  const [mode, setMode] = useState<"signup" | "signin">(modeParam ?? "signup");
  const [step, setStep] = useState<"auth" | "profile">("auth");
  const [accountType, setAccountType] = useState<AccountType>("business");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [company, setCompany] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [acceptedCharte, setAcceptedCharte] = useState(false);
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);
  const [acceptedAge, setAcceptedAge] = useState(false);
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [siret, setSiret] = useState<SiretCheck>({
    siret: "",
    denomination: null,
    verified: false,
  });
  const [tvaIntracom, setTvaIntracom] = useState("");
  const [euCountry, setEuCountry] = useState<"FR" | "BE" | "LU" | "DE">("FR");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const [commercialId, setCommercialId] = useState<string | null>(null);
  const [commercialName, setCommercialName] = useState<string | null>(null);
  const [inviteAdvertiserId, setInviteAdvertiserId] = useState<string | null>(null);
  const [inviterName, setInviterName] = useState<string | null>(null);
  const resolveRefFn = useServerFn(resolveReferralCode);
  const resolveInviteFn = useServerFn(resolveAdvertiserInviteCode);
  const linkAdvertiserReferralFn = useServerFn(linkAdvertiserReferral);
  const welcomeEmailFn = useServerFn(sendAdvertiserWelcomeEmail);
  const callAdvertiserAi = useServerFn(generateAdvertiserInscriptionSuggestion);
  const [aiPanelOpen, setAiPanelOpen] = useState(false);
  const [aiContext, setAiContext] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");
  const [aiSessionExpired, setAiSessionExpired] = useState(false);
  const [aiFilled, setAiFilled] = useState<string[]>([]);

  const goNext = () => {
    if (redirect) window.location.href = redirect;
    else navigate({ to: "/advertiser" });
  };

  useEffect(() => {
    if (ref) {
      resolveRefFn({ data: { code: ref } }).then((res: any) => {
        if (res.ok) {
          setCommercialId(res.commercialId);
          setCommercialName(res.name);
        }
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref]);

  useEffect(() => {
    // Le code d'invitation est résolu une fois connecté (étape profil).
    if (invite && step === "profile") {
      resolveInviteFn({ data: { code: invite } })
        .then((res: any) => {
          if (res.ok) {
            setInviteAdvertiserId(res.advertiserId);
            setInviterName(res.name);
          }
        })
        .catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invite, step]);

  useEffect(() => {
    (async () => {
      const session = await getOrRefreshSession();
      if (session) {
        // mode=signin means the user explicitly wants to sign in fresh
        // (e.g. came from the "reconnectez-vous" AI panel link).
        // Sign them out instead of auto-redirecting to the dashboard.
        if (modeParam === "signin") {
          await supabase.auth.signOut();
          return;
        }
        const { data: existing } = await supabase
          .from("advertiser_profiles")
          .select("id")
          .eq("user_id", session.user.id)
          .maybeSingle();
        if (existing) goNext();
        else setStep("profile");
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
          options: { emailRedirectTo: `${window.location.origin}/advertiser/inscription` },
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
        setError(t("advertiser.inscription.error_duplicate"));
        setLoading(false);
        return;
      }
      if (!signUpData.session) {
        setMode("signin");
        setError(t("advertiser.inscription.error_verify_email"));
        setLoading(false);
        return;
      }
    } else {
      const { error, wasServiceError } = await withAuthRetry(() =>
        supabase.auth.signInWithPassword({ email, password }),
      );
      if (error) {
        setError(
          wasServiceError
            ? t("auth.error_service_unavailable")
            : error.message === "Invalid login credentials"
              ? t("advertiser.inscription.error_invalid_credentials")
              : (error.message ?? t("auth.error_network")),
        );
        setLoading(false);
        return;
      }
      const session = await getOrRefreshSession();
      if (session) {
        const { data: existing } = await supabase
          .from("advertiser_profiles")
          .select("id")
          .eq("user_id", session.user.id)
          .maybeSingle();
        if (existing) {
          goNext();
          return;
        }
      }
    }
    setStep("profile");
    setLoading(false);
  };

  const handleAdvertiserAiGenerate = async () => {
    setAiError("");
    setAiSessionExpired(false);
    if (aiContext.trim().length < 10) {
      setAiError("Décrivez votre activité en au moins 10 caractères.");
      return;
    }
    setAiLoading(true);
    try {
      let session = await getOrRefreshSession();
      if (!session) {
        setAiSessionExpired(true);
        return;
      }
      let res = await callAdvertiserAi({
        data: { advertiserContext: aiContext.trim(), accountType, _auth: session.access_token },
      });
      // Token may be stale — force-refresh and retry once before showing session error
      if (!res.ok && res.code === "UNAUTHORIZED") {
        const { data: refreshed } = await supabase.auth.refreshSession();
        if (refreshed.session?.access_token) {
          session = refreshed.session;
          res = await callAdvertiserAi({
            data: { advertiserContext: aiContext.trim(), accountType, _auth: session.access_token },
          });
        }
      }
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
        filled.push(t("advertiser.inscription.label_full_name"));
      }
      if (res.suggestion.company) {
        setCompany(res.suggestion.company);
        filled.push(t("advertiser.inscription.label_company"));
      }
      if (res.suggestion.city) {
        setCity(res.suggestion.city);
        filled.push(t("advertiser.inscription.label_city"));
      }
      if (filled.length === 0) {
        setAiError(
          accountType === "individual"
            ? "L'IA n'a pas trouvé de nom ni de ville dans votre texte. Décrivez-vous avec votre prénom, votre nom et votre ville."
            : "L'IA n'a pas trouvé de nom, d'entreprise ni de ville dans votre texte. Décrivez votre activité avec votre nom, votre société et votre ville.",
        );
      } else {
        setAiFilled(filled);
        setAiPanelOpen(false);
      }
    } catch {
      setAiError("Une erreur inattendue est survenue. Réessayez.");
    } finally {
      setAiLoading(false);
    }
  };

  const handleProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!acceptedCharte) {
      setError(t("advertiser.inscription.error_charte"));
      return;
    }
    if (!acceptedPrivacy) {
      setError(t("advertiser.inscription.error_privacy"));
      return;
    }
    if (!acceptedAge) {
      setError(t("advertiser.inscription.error_age"));
      return;
    }
    if (accountType === "business" && !siret.verified) {
      setError(t("advertiser.inscription.error_siret"));
      return;
    }
    if (accountType === "individual" && address.trim().length < 5) {
      setError(t("advertiser.inscription.error_address"));
      return;
    }
    if (phone && !isValidPhone(phone, market)) {
      setError(t(market === "US" ? "common.phone_invalid_us" : "common.phone_invalid"));
      return;
    }
    setLoading(true);
    const session = await getOrRefreshSession();
    if (!session) {
      setError(t("advertiser.inscription.error_session"));
      setLoading(false);
      return;
    }
    const CGU_VERSION = "2026-11";
    const now = new Date().toISOString();
    const payload: Record<string, unknown> = {
      user_id: session.user.id,
      full_name: fullName,
      phone: phone ? (normalizePhoneForMarket(phone, market) ?? null) : null,
      city: city || null,
      account_type: accountType,
      cgu_version: CGU_VERSION,
      cgu_accepted_at: now,
      terms_accepted_at: now,
      terms_version: CGU_VERSION,
      privacy_accepted_at: now,
      privacy_version: CGU_VERSION,
      marketing_consent: marketingConsent,
      marketing_consent_at: marketingConsent ? now : null,
      commercial_id: commercialId ?? null,
    };
    if (accountType === "business") {
      payload.company = company || siret.denomination;
      payload.siret = siret.siret;
      payload.siret_denomination = siret.denomination;
      payload.siret_verified_at = new Date().toISOString();
      payload.tva_intracom = tvaIntracom.trim() || null;
    } else {
      payload.company = null;
      payload.address = address;
    }
    payload.country_code = euCountry;
    const { error } = await supabase.from("advertiser_profiles").insert(payload as never);
    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }
    if (invite) {
      await linkAdvertiserReferralFn({ data: { inviteCode: invite } }).catch(() => {});
    }
    void track("signup_completed", { role: "advertiser", account_type: accountType });
    firePixelEvent("CompleteRegistration", { content_name: "advertiser" });
    void welcomeEmailFn({ data: {} }).catch(() => {});
    goNext();
  };

  return (
    <div className="min-h-screen bg-background p-4 flex items-center justify-center">
      <div className="w-full max-w-md rounded-3xl border border-border bg-card p-6 text-left shadow-elevated sm:p-8">
        <Link
          to="/"
          className="text-xs uppercase tracking-widest text-muted-foreground hover:text-foreground"
        >
          {t("advertiser.inscription.back")}
        </Link>

        {step === "auth" ? (
          <>
            <h1 className="text-center mt-5 mb-2 font-display text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
              {mode === "signup"
                ? t("advertiser.inscription.auth_signup_title")
                : t("advertiser.inscription.auth_signin_title")}
            </h1>
            <p className="text-center text-sm text-muted-foreground mb-6">
              {mode === "signup"
                ? t("advertiser.inscription.auth_signup_desc")
                : t("advertiser.inscription.auth_signin_desc")}
              {mode === "signup" && (
                <>
                  {" "}
                  <Link to="/advertiser/briefs/nouveau" className="text-primary underline text-xs">
                    {t("advertiser.inscription.no_account_link")}
                  </Link>
                  {" · "}
                  <Link to="/advertiser/exemples" className="text-primary underline text-xs">
                    {t("advertiser.inscription.examples_link")}
                  </Link>
                </>
              )}
            </p>
            <form onSubmit={handleAuth} className="space-y-4">
              <HoneypotField value={honeypot} onChange={setHoneypot} />
              <Input
                label={t("advertiser.inscription.label_email")}
                type="email"
                value={email}
                onChange={setEmail}
                required
              />
              <div>
                <Input
                  label={t("advertiser.inscription.label_password")}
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
                      {t("advertiser.inscription.forgot_password")}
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
                    ? t("advertiser.inscription.btn_signup")
                    : t("advertiser.inscription.btn_signin")}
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
                ? t("advertiser.inscription.toggle_to_signin")
                : t("advertiser.inscription.toggle_to_signup")}
            </button>
          </>
        ) : (
          <>
            <h1 className="text-center mt-5 mb-2 font-display text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
              {t("advertiser.inscription.profile_title")}
            </h1>
            <SignedInBanner onSignedOut={() => setStep("auth")} />
            {commercialName && (
              <div
                className="mt-3 rounded-lg border border-emerald-500/30 bg-emerald-500/5 px-4 py-2.5 text-xs text-emerald-700 dark:text-emerald-400"
                dangerouslySetInnerHTML={{
                  __html: t("advertiser.inscription.referral_banner", {
                    name: htmlEscape(commercialName),
                  }),
                }}
              />
            )}
            {inviterName && (
              <div className="mt-3 rounded-lg border border-primary/30 bg-primary/10 px-4 py-2.5 text-xs text-primary dark:text-primary">
                🎁 {t("advertiser.inscription.invite_banner", { name: inviterName })}
              </div>
            )}
            <p className="text-sm text-muted-foreground mt-4 mb-6">
              {t("advertiser.inscription.profile_desc")}
            </p>

            <div className="grid grid-cols-2 gap-2 mb-6 p-1 rounded-lg bg-secondary">
              {(["business", "individual"] as AccountType[]).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setAccountType(type)}
                  className={`px-3 py-2 rounded-md text-sm font-medium transition ${accountType === type ? "bg-card shadow text-foreground" : "text-muted-foreground hover:text-foreground"}`}
                >
                  {type === "business"
                    ? t("advertiser.inscription.type_business")
                    : t("advertiser.inscription.type_individual")}
                </button>
              ))}
            </div>

            <AiAssistantPanel
              open={aiPanelOpen}
              onOpenChange={(v) => {
                setAiPanelOpen(v);
                if (!v) {
                  setAiError("");
                  setAiSessionExpired(false);
                }
              }}
              context={aiContext}
              onContextChange={setAiContext}
              onGenerate={handleAdvertiserAiGenerate}
              loading={aiLoading}
              error={aiError}
              sessionExpired={aiSessionExpired}
              sessionExpiredHref="/advertiser/inscription?mode=signin"
              onReconnectClick={async () => {
                try {
                  await supabase.auth.signOut();
                } catch {
                  /* ignore */
                }
                // Belt-and-suspenders: wipe all Supabase auth keys from localStorage
                // so the page's useEffect can't auto-redirect back to the dashboard.
                try {
                  Object.keys(localStorage)
                    .filter((k) => k.startsWith("sb-"))
                    .forEach((k) => localStorage.removeItem(k));
                } catch {
                  /* ignore */
                }
                window.location.href = "/advertiser/inscription?mode=signin";
              }}
              title={t("advertiser.inscription.ai_panel_title")}
              description={t("advertiser.inscription.ai_panel_desc")}
              placeholder={t("advertiser.inscription.ai_placeholder")}
              generateLabel={t("advertiser.inscription.ai_generate")}
              generateLoadingLabel={t("advertiser.inscription.ai_generating")}
              filledMessage={
                aiFilled.length > 0
                  ? t("advertiser.inscription.ai_filled", { fields: aiFilled.join(", ") })
                  : undefined
              }
              onDismissFilled={() => setAiFilled([])}
            />

            <div className="mb-4">
              <p className="text-sm font-medium mb-2">
                {t("advertiser.inscription.label_country")}
              </p>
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

            <form onSubmit={handleProfile} className="space-y-4">
              <Input
                label={t("advertiser.inscription.label_full_name")}
                value={fullName}
                onChange={setFullName}
                required
              />

              {accountType === "business" ? (
                <>
                  <SiretField
                    value={siret}
                    onChange={(v) => {
                      setSiret(v);
                      if (v.verified) setError("");
                    }}
                  />
                  <Input
                    label={t("advertiser.inscription.label_company")}
                    value={company}
                    onChange={setCompany}
                  />
                  <div>
                    <label htmlFor="tva_intracom" className="block text-sm font-medium mb-1.5">
                      {t("advertiser.inscription.label_tva_intracom")}
                      <span className="ml-1 text-xs text-muted-foreground">
                        {t("advertiser.inscription.label_tva_intracom_hint")}
                      </span>
                    </label>
                    <input
                      id="tva_intracom"
                      type="text"
                      value={tvaIntracom}
                      onChange={(e) => setTvaIntracom(e.target.value.toUpperCase())}
                      placeholder="Ex: BE0411905847, LU12345678, DE123456789"
                      maxLength={20}
                      className="w-full rounded-lg bg-input border border-border px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                    />
                    <p className="mt-1 text-xs text-muted-foreground">
                      {t("advertiser.inscription.tva_intracom_note")}
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="block text-sm font-medium mb-1.5">
                      {t("advertiser.inscription.label_address")}
                    </label>
                    <textarea
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      required
                      rows={2}
                      maxLength={300}
                      placeholder={t("advertiser.inscription.address_placeholder")}
                      className="w-full rounded-lg bg-input border border-border px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                    />
                  </div>
                  <div
                    className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200"
                    dangerouslySetInnerHTML={{
                      __html: t("advertiser.inscription.individual_warning"),
                    }}
                  />
                </>
              )}

              <Input
                label={t("advertiser.inscription.label_phone")}
                type="tel"
                value={phone}
                onChange={setPhone}
                maxLength={30}
                placeholder={market === "US" ? "(555) 123-4567" : "06 12 34 56 78"}
              />
              <Input
                label={t("advertiser.inscription.label_city")}
                value={city}
                onChange={setCity}
                maxLength={100}
              />

              <label className="flex items-start gap-2 text-xs text-muted-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptedAge}
                  onChange={(e) => setAcceptedAge(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-border"
                />
                <span>{t("advertiser.inscription.age_confirm")}</span>
              </label>

              <label className="flex items-start gap-2 text-xs text-muted-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptedCharte}
                  onChange={(e) => setAcceptedCharte(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-border"
                />
                <span dangerouslySetInnerHTML={{ __html: t("advertiser.inscription.cgu_label") }} />
              </label>

              <label className="flex items-start gap-2 text-xs text-muted-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptedPrivacy}
                  onChange={(e) => setAcceptedPrivacy(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-border"
                />
                <span>
                  {t("advertiser.inscription.privacy_accept")}{" "}
                  <a href="/confidentialite" className="underline hover:text-foreground">
                    {t("advertiser.inscription.privacy_link_label")}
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
                <span>{t("advertiser.inscription.marketing_consent")}</span>
              </label>

              {error && <Err msg={error} />}
              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-14 rounded-full bg-primary text-primary-foreground px-6 py-3.5 text-base font-bold shadow-orange-glow hover:bg-primary/90 transition disabled:opacity-60 disabled:shadow-none"
              >
                {loading ? "..." : t("advertiser.inscription.btn_continue")}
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
