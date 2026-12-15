/**
 * Return destinations handed to payment providers (Stripe, CinetPay) must stay on MoveSpot.
 * A caller-supplied URL is kept only when it points at one of this project's own hosts;
 * anything else falls back to a fixed page on the production site.
 */
const PRODUCTION_ORIGIN = "https://move-spot.com";
const PRODUCTION_HOSTS = new Set(["move-spot.com", "www.move-spot.com", "move-spot.lovable.app"]);
const PROJECT_ID = "6602bfc2-6e2e-40ba-b6c6-422637ac09e4";
const PROJECT_HOST_SUFFIXES = [
  ".lovable.app",
  ".lovableproject.com",
  ".lovableproject-dev.com",
] as const;
export function isAllowedReturnUrl(candidate: string): boolean {
  let url: URL;
  try {
    url = new URL(candidate);
  } catch {
    return false;
  }
  if (url.username || url.password) return false;
  const host = url.hostname.toLowerCase();
  if (url.protocol !== "https:") {
    // Allow localhost only in non-production environments (development preview)
    if (
      (host === "localhost" || host === "127.0.0.1") &&
      process.env.NODE_ENV !== "production"
    )
      return true;
    return false;
  }
  if (PRODUCTION_HOSTS.has(host)) return true;
  // Preview hosts of this project only: the project id is part of the first label.
  const firstLabel = host.split(".")[0] ?? "";
  return (
    firstLabel.includes(PROJECT_ID) && PROJECT_HOST_SUFFIXES.some((suffix) => host.endsWith(suffix))
  );
}

export function safeReturnUrl(candidate: string, fallbackPath: string): string {
  if (isAllowedReturnUrl(candidate)) return candidate;
  const path = fallbackPath.startsWith("/") ? fallbackPath : `/${fallbackPath}`;
  return `${PRODUCTION_ORIGIN}${path}`;
}

/**
 * In-app redirect targets taken from the address bar: only same-site paths are accepted.
 * Returns undefined for absolute URLs, protocol-relative URLs and anything with a scheme.
 */
export function safeInternalPath(candidate: unknown): string | undefined {
  if (typeof candidate !== "string") return undefined;
  const value = candidate.trim();
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return undefined;
  if (/[\u0000-\u001f]/.test(value)) return undefined;
  return value;
}
