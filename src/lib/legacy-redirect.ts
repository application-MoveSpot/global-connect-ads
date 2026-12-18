import { redirect } from "@tanstack/react-router";

/**
 * Anciennes adresses en français (/proprietaire, /annonceur, /chauffeur, /prestataire) encore
 * présentes dans des e-mails et notifications déjà envoyés. Chacune est renvoyée vers l'espace
 * actuel (/owner, /advertiser, /driver, /provider) en gardant le chemin, les paramètres et l'ancre.
 */
export function legacyIndexRedirect(target: string) {
  return () => {
    throw redirect({ to: target as never, replace: true });
  };
}

export function legacySplatRedirect(target: string) {
  return ({
    params,
    location,
  }: {
    params: { _splat?: string };
    location: { search: unknown; hash: string };
  }) => {
    const rest = (params._splat ?? "").replace(/^\/+/, "");
    throw redirect({
      to: (rest ? `${target}/${rest}` : target) as never,
      search: location.search as never,
      hash: location.hash || undefined,
      replace: true,
    });
  };
}
