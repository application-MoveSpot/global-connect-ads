import {
  Outlet,
  Link,
  createRootRouteWithContext,
  HeadContent,
  Scripts,
  useRouter,
  useLocation,
} from "@tanstack/react-router";
import { CSP_HEADER } from "@/lib/security/csp";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import i18n from "@/lib/i18n";
import { RegionProvider } from "@/lib/region-context";
import { AppUpdateGuard } from "@/components/app/AppUpdateGuard";
import { BetaGuard } from "@/components/app/BetaGuard";
import { SessionKeeper } from "@/components/app/SessionKeeper";
import { AppBrandShell } from "@/components/app/AppBrandShell";
import { LanguageAuditGuard } from "@/components/app/LanguageAuditGuard";
import { StatusBanner } from "@/components/app/StatusBanner";
import { TestEnvBanner } from "@/components/app/TestEnvBanner";
import { CookieBanner } from "@/components/app/CookieBanner";
import { OfflineBanner } from "@/components/app/OfflineBanner";
import { initSentry, Sentry } from "@/lib/sentry";
import { supabase } from "@/integrations/supabase/client";
import { captureUtm } from "@/lib/analytics/utm";
import { initPixels, firePixelEvent } from "@/lib/analytics/pixels";
import appCss from "../styles.css?url";

initSentry();

function NotFoundComponent() {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">{t("root.not_found_title")}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{t("root.not_found_desc")}</p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {t("root.not_found_cta")}
          </Link>
        </div>
      </div>
    </div>
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const Route = (createRootRouteWithContext as any)()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "MoveSpot" },
      { property: "og:locale", content: "fr_FR" },
      { property: "og:image", content: "https://move-spot.com/og-image.png" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "MoveSpot — Publicité mobile sur véhicules" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: "https://move-spot.com/og-image.png" },
      { name: "theme-color", content: "#08090F" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-title", content: "MoveSpot" },
      { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "google-site-verification", content: "Zxfh0u093_IIhcQhtBVtR8IOteGY8APBba1oQcwcOWQ" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      // Preconnect aux origines critiques — réduit le TTFB et améliore le LCP.
      // Supabase : auth + data fetching dès le premier rendu.
      { rel: "preconnect", href: "https://kbloaebbwgzudtkrvulp.supabase.co" },
      // Stripe : chargement anticipé du JS de paiement.
      { rel: "dns-prefetch", href: "https://js.stripe.com" },
      // Mapbox : tile requests sur les pages flotte/suivi.
      { rel: "dns-prefetch", href: "https://api.mapbox.com" },
      { rel: "dns-prefetch", href: "https://events.mapbox.com" },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "shortcut icon", href: "/favicon.ico" },
      { rel: "icon", href: "/icon-192.png", type: "image/png" },
      { rel: "apple-touch-icon", href: "/icon-512.png" },
      { rel: "apple-touch-icon", sizes: "192x192", href: "/icon-192.png" },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "Organization",
              "@id": "https://move-spot.com/#organization",
              name: "MoveSpot",
              legalName: "MoveSpot",
              taxID: "804671444",
              identifier: {
                "@type": "PropertyValue",
                name: "SIRET",
                value: "80467144400052",
              },
              url: "https://move-spot.com",
              email: "contact@move-spot.com",
              logo: {
                "@type": "ImageObject",
                url: "https://move-spot.com/og-image.png",
                width: 1200,
                height: 630,
              },
              description:
                "Marketplace de publicité mobile sur véhicules (food trucks, vans, taxis, scooters). Marchés : France, Europe, Afrique, Asie, États-Unis.",
              areaServed: [
                { "@type": "Country", name: "France" },
                { "@type": "Continent", name: "Europe" },
                { "@type": "Continent", name: "Africa" },
                { "@type": "Continent", name: "Asia" },
                { "@type": "Country", name: "United States" },
              ],
              address: {
                "@type": "PostalAddress",
                streetAddress: "1 Lot, Immeuble Sud Jarry, ZAC de Houelbourg",
                addressLocality: "Baie-Mahault",
                postalCode: "97122",
                addressRegion: "Guadeloupe",
                addressCountry: "FR",
              },
              contactPoint: {
                "@type": "ContactPoint",
                email: "contact@move-spot.com",
                contactType: "customer service",
                areaServed: "FR",
                availableLanguage: ["French", "English"],
              },
              paymentAccepted: "Carte Bancaire, Visa, Mastercard, Stripe",
              currenciesAccepted: "EUR",
              foundingDate: "2026",
              foundingLocation: {
                "@type": "Place",
                address: {
                  "@type": "PostalAddress",
                  addressLocality: "Baie-Mahault",
                  addressRegion: "Guadeloupe",
                  addressCountry: "FR",
                },
              },
              knowsAbout: [
                "publicité mobile",
                "vehicle wrap advertising",
                "fleet advertising",
                "out-of-home advertising",
              ],
            },
            {
              "@type": "WebSite",
              "@id": "https://move-spot.com/#website",
              url: "https://move-spot.com",
              name: "MoveSpot",
              inLanguage: "fr-FR",
              publisher: { "@id": "https://move-spot.com/#organization" },
              potentialAction: {
                "@type": "SearchAction",
                target: {
                  "@type": "EntryPoint",
                  urlTemplate: "https://move-spot.com/providers?q={search_term_string}",
                },
                "query-input": "required name=search_term_string",
              },
            },
            {
              "@type": ["LocalBusiness", "AdvertisingAgency"],
              "@id": "https://move-spot.com/#localbusiness",
              name: "MoveSpot",
              legalName: "MoveSpot",
              url: "https://move-spot.com",
              email: "contact@move-spot.com",
              image: "https://move-spot.com/og-image.png",
              logo: "https://move-spot.com/og-image.png",
              description:
                "Marketplace de publicité mobile sur véhicules (food trucks, vans, taxis, scooters). Connectez annonceurs et flottes en France, Europe, Afrique, Asie et États-Unis.",
              address: {
                "@type": "PostalAddress",
                streetAddress: "1 Lot, Immeuble Sud Jarry, ZAC de Houelbourg",
                addressLocality: "Baie-Mahault",
                postalCode: "97122",
                addressRegion: "Guadeloupe",
                addressCountry: "FR",
              },
              geo: {
                "@type": "GeoCoordinates",
                latitude: 16.2635,
                longitude: -61.5816,
              },
              areaServed: [
                { "@type": "City", name: "Baie-Mahault" },
                { "@type": "City", name: "Pointe-à-Pitre" },
                { "@type": "City", name: "Jarry" },
                { "@type": "City", name: "Le Gosier" },
                { "@type": "City", name: "Basse-Terre" },
                { "@type": "AdministrativeArea", name: "Guadeloupe" },
                { "@type": "Country", name: "France" },
                { "@type": "Continent", name: "Europe" },
                { "@type": "Continent", name: "Africa" },
                { "@type": "Continent", name: "Asia" },
                { "@type": "Country", name: "United States" },
              ],
              priceRange: "€€",
              currenciesAccepted: "EUR",
              paymentAccepted: "Carte Bancaire, Visa, Mastercard, Stripe",
              openingHoursSpecification: [
                {
                  "@type": "OpeningHoursSpecification",
                  dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
                  opens: "09:00",
                  closes: "18:00",
                },
              ],
              contactPoint: {
                "@type": "ContactPoint",
                email: "contact@move-spot.com",
                contactType: "customer service",
                availableLanguage: ["French", "English"],
              },
              parentOrganization: { "@id": "https://move-spot.com/#organization" },
            },
          ],
        }),
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  const isPromoStudio = useLocation().pathname.startsWith("/promo-");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  // Le serveur utilise toujours le français. Le premier rendu navigateur doit
  // être identique ; la langue détectée est appliquée juste après l’hydratation.
  // useTranslation() re-rend ensuite le shell lors d’un changement de langue.
  const lang = !hydrated || isPromoStudio ? "fr" : (i18n.resolvedLanguage ?? "fr");

  return (
    <html lang={lang} dir={lang === "ar" ? "rtl" : "ltr"} suppressHydrationWarning>
      <head>
        <HeadContent />
        <meta httpEquiv="Content-Security-Policy" content={CSP_HEADER} />
        <meta name="referrer" content="strict-origin-when-cross-origin" />
      </head>
      <body>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground"
        >
          {!hydrated || isPromoStudio ? "Aller au contenu principal" : t("root.skip_to_content")}
        </a>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();
  const isPromoStudio = useLocation().pathname.startsWith("/promo-");

  useEffect(() => {
    captureUtm();
    initPixels();
    firePixelEvent("PageView");

    // Rejoue captureUtm() si le visiteur accepte les cookies après le chargement
    // initial (les paramètres UTM présents dans l'URL sont alors capturés).
    const onConsentChange = (e: Event) => {
      const detail = (e as CustomEvent<string | null>).detail;
      if (detail === "accepted") captureUtm();
    };
    window.addEventListener("ms-consent-change", onConsentChange);

    const unsubRouter = router.subscribe("onResolved", () => {
      firePixelEvent("PageView");
    });

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    let unsubAuth: (() => void) | undefined;
    try {
      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, session) => {
        if (session?.user) {
          Sentry.setUser({ id: session.user.id });
        } else {
          Sentry.setUser(null);
        }
      });
      unsubAuth = () => subscription.unsubscribe();
    } catch {
      // Supabase env vars missing (CI/dev without credentials)
    }

    return () => {
      unsubRouter();
      unsubAuth?.();
      window.removeEventListener("ms-consent-change", onConsentChange);
    };
  }, []);

  return (
    <Sentry.ErrorBoundary fallback={<ErrorFallback />}>
      <QueryClientProvider client={queryClient}>
        <RegionProvider>
          {!isPromoStudio && <OfflineBanner />}
          {!isPromoStudio && <TestEnvBanner />}
          <SessionKeeper />
          <AppUpdateGuard />
          <LanguageAuditGuard />
          {!isPromoStudio && <StatusBanner />}
          {isPromoStudio ? (
            <BetaGuard>
              <Outlet />
            </BetaGuard>
          ) : (
            <AppBrandShell>
              <BetaGuard>
                <Outlet />
              </BetaGuard>
            </AppBrandShell>
          )}
          {!isPromoStudio && <CookieBanner />}
        </RegionProvider>
      </QueryClientProvider>
    </Sentry.ErrorBoundary>
  );
}

function ErrorFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-4xl font-bold text-foreground mb-4">Une erreur est survenue</h1>
        <p className="text-muted-foreground mb-6">Veuillez recharger la page.</p>
        <button
          onClick={() => window.location.reload()}
          className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Recharger
        </button>
      </div>
    </div>
  );
}
