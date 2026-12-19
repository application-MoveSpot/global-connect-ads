import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import fr from "../locales/fr.json";

export const SUPPORTED_LANGS = ["fr", "en", "ar"] as const;
export type SupportedLang = (typeof SUPPORTED_LANGS)[number];

// Track which locales are already bundled to avoid duplicate loads.
const loadedLangs = new Set<SupportedLang>(["fr"]);

/**
 * Loads a non-French locale bundle on demand and registers it with i18next.
 * Called before every changeLanguage() invocation for non-default languages.
 * en.json (~304 KB) and ar.json (~16 KB) are excluded from the initial bundle;
 * this reduces first-load JS by ~620 KB and directly improves LCP.
 */
export async function ensureLang(lang: SupportedLang): Promise<void> {
  if (loadedLangs.has(lang)) return;
  loadedLangs.add(lang);
  const mod =
    lang === "en" ? await import("../locales/en.json") : await import("../locales/ar.json");
  i18n.addResourceBundle(lang, "translation", mod.default, true, true);
}

function getInitialLanguage(): SupportedLang {
  if (typeof window === "undefined") return "fr";

  // 1. Explicit user choice (highest priority)
  try {
    const stored = localStorage.getItem("movespot_lang");
    if (stored === "fr" || stored === "en" || stored === "ar") return stored;
  } catch {
    // erreur ignorée volontairement
  }

  // 2. Browser/OS language — e.g. "fr-FR", "en-US", "ar-SA"
  const browserLangs = navigator.languages?.length ? navigator.languages : [navigator.language];

  for (const lang of browserLangs) {
    const code = lang.split("-")[0].toLowerCase() as SupportedLang;
    if (SUPPORTED_LANGS.includes(code)) return code;
  }

  // 3. Default
  return "fr";
}

// Initialize with French only — saves ~620 KB from the initial JS bundle.
// Other locales are fetched lazily by ensureLang() when first needed.
i18n.use(initReactI18next).init({
  resources: { fr: { translation: fr } },
  lng: "fr",
  fallbackLng: "fr",
  supportedLngs: [...SUPPORTED_LANGS],
  returnNull: false,
  returnEmptyString: false,
  interpolation: { escapeValue: false },
  initAsync: false,
});

if (typeof window !== "undefined") {
  // Lazy-apply the user's real language after the page renders.
  // French users see no flash; English/Arabic users see a brief French→target switch.
  const initialLang = getInitialLanguage();
  if (initialLang !== "fr") {
    void ensureLang(initialLang).then(() => i18n.changeLanguage(initialLang));
  }

  try {
    const stored = localStorage.getItem("movespot_lang");
    if (stored && SUPPORTED_LANGS.includes(stored as SupportedLang) && stored !== "fr") {
      void ensureLang(stored as SupportedLang).then(() => i18n.changeLanguage(stored));
    }
  } catch {
    // erreur ignorée volontairement
  }

  i18n.on("languageChanged", (lng) => {
    document.documentElement.dir = lng === "ar" ? "rtl" : "ltr";
    document.documentElement.lang = lng;
  });

  // Initial apply (always starts at "fr" until ensureLang resolves)
  const current = i18n.language;
  document.documentElement.dir = current === "ar" ? "rtl" : "ltr";
  document.documentElement.lang = current;
}

export default i18n;
