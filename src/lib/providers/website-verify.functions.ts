import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { assertRateLimit, getRequestIp } from "@/lib/rateLimit.server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { parsePublicHttpsUrl } from "@/lib/security/public-url";

type VerifyResult =
  | {
      ok: true;
      url: string;
      https: boolean;
      status: number;
      title: string | null;
      warnings: string[];
    }
  | { ok: false; error: string };

const SUSPICIOUS_TLDS = [".zip", ".mov", ".xyz", ".top", ".tk", ".ml", ".ga", ".cf", ".gq"];
const SUSPICIOUS_KEYWORDS = [
  "login-",
  "secure-",
  "verify-",
  "account-update",
  "free-money",
  "bitcoin-gift",
];

const MAX_REDIRECTS = 3;

export const verifyWebsite = createServerFn({ method: "POST" })
  // Utilisé pendant l'inscription prestataire, une fois le compte créé.
  .middleware([requireSupabaseAuth])
  .validator((d: { url: string }) => z.object({ url: z.string().min(4).max(300) }).parse(d))
  .handler(async ({ data, context }): Promise<VerifyResult> => {
    assertRateLimit(`verify-website:${getRequestIp()}`, { maxRequests: 5, windowMs: 60_000 });
    // Réservé aux prestataires enregistrés uniquement.
    const { data: provider } = await context.supabase
      .from("provider_profiles")
      .select("id")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (!provider) {
      return { ok: false, error: "Accès réservé aux prestataires enregistrés." };
    }
    let rawUrl: URL;
    try {
      rawUrl = new URL(data.url.trim());
    } catch {
      return { ok: false, error: "URL invalide. Utilisez le format https://votre-entreprise.fr" };
    }
    if (rawUrl.protocol !== "https:") {
      return {
        ok: false,
        error: "Le site doit être en HTTPS (https://...) — un site non sécurisé n'est pas accepté.",
      };
    }
    // Seuls de vrais sites publics sont contactés : ni adresse IP, ni nom interne, ni port exotique.
    const url = parsePublicHttpsUrl(rawUrl.toString());
    if (!url) {
      return {
        ok: false,
        error:
          "Adresse non acceptée. Indiquez le site public de votre entreprise (https://votre-entreprise.fr).",
      };
    }
    const host = url.hostname.toLowerCase();
    const warnings: string[] = [];
    if (SUSPICIOUS_TLDS.some((t) => host.endsWith(t))) {
      warnings.push(
        `Extension de domaine ${host.slice(host.lastIndexOf("."))} souvent associée à des sites frauduleux.`,
      );
    }
    if (SUSPICIOUS_KEYWORDS.some((k) => host.includes(k) || url.pathname.includes(k))) {
      warnings.push("Le domaine contient des mots souvent utilisés dans des sites d'hameçonnage.");
    }

    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 8000);
      // Les redirections sont suivies une à une : chaque étape doit rester un site public.
      let current = url;
      let res: Response | null = null;
      for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
        res = await fetch(current.toString(), {
          method: "GET",
          redirect: "manual",
          signal: ctrl.signal,
          headers: { "User-Agent": "MoveSpotBot/1.0 (+verification)" },
        });
        if (res.status < 300 || res.status >= 400) break;
        const location = res.headers.get("location");
        const next = location ? parsePublicHttpsUrl(new URL(location, current).toString()) : null;
        if (!next || hop === MAX_REDIRECTS) {
          clearTimeout(t);
          return {
            ok: false,
            error: "Le site redirige vers une adresse non acceptée. Vérifiez l'URL.",
          };
        }
        current = next;
      }
      clearTimeout(t);
      if (!res || !res.ok) {
        return {
          ok: false,
          error: `Le site répond avec une erreur ${res?.status ?? ""}. Vérifiez l'URL.`,
        };
      }
      const html = (await res.text()).slice(0, 50000);
      const titleMatch = html.match(/<title[^>]*>([^<]{1,200})<\/title>/i);
      const title = titleMatch?.[1] ? titleMatch[1].trim() : null;
      if (/phishing|malware|suspended|under construction|coming soon|parked domain/i.test(html)) {
        warnings.push(
          "Contenu suspect détecté sur la page (parking, hameçonnage ou site inactif).",
        );
      }
      return { ok: true, url: url.toString(), https: true, status: res.status, title, warnings };
    } catch (err: unknown) {
      const isAbort = err instanceof Error && err.name === "AbortError";
      return {
        ok: false,
        error: `Site inaccessible (${isAbort ? "délai dépassé" : "réseau"}). Vérifiez l'URL.`,
      };
    }
  });
