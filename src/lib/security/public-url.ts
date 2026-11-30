/**
 * A URL the server is asked to fetch on a user's behalf must be an ordinary public website:
 * HTTPS on the default port, a real domain name, no credentials, and never an IP address,
 * localhost or an internal name.
 */
const INTERNAL_SUFFIXES = [".local", ".localhost", ".internal", ".lan", ".home", ".corp", ".arpa"];

export function parsePublicHttpsUrl(candidate: string): URL | null {
  let url: URL;
  try {
    url = new URL(candidate.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  if (url.username || url.password) return null;
  if (url.port && url.port !== "443") return null;
  const host = url.hostname.toLowerCase().replace(/\.$/, "");
  if (!host.includes(".")) return null;
  if (host.startsWith("[") || host.includes(":")) return null; // IPv6 literal
  if (/^[\d.]+$/.test(host) || /^0x/i.test(host)) return null; // IPv4 literal (any notation)
  if (host === "localhost" || INTERNAL_SUFFIXES.some((s) => host.endsWith(s))) return null;
  const tld = host.slice(host.lastIndexOf(".") + 1);
  if (!/^[a-z]{2,}$/.test(tld)) return null;
  return url;
}
