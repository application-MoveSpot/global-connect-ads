/**
 * Lance le workflow GitHub de la sonde synthétique (synthetic-signup.yml) par l'API GitHub.
 *
 * Les déclencheurs planifiés de GitHub Actions sont « au mieux » : retardés ou sautés quand la
 * plateforme est chargée (≈ 2 exécutions en 8 h au lieu de 32). Un Worker Cloudflare, dont le
 * déclencheur planifié est ponctuel, appelle donc ce code toutes les 15 minutes.
 */

export const PROBE_REPO = "application-MoveSpot/global-connect-ads";
export const PROBE_WORKFLOW = "synthetic-signup.yml";
export const PROBE_REF = "main";

export type ProbeDispatchEnv = { GITHUB_DISPATCH_TOKEN?: string };

export type DispatchResult = { ok: true } | { ok: false; reason: string };

const sleepMs = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Une tentative. Renvoie le code HTTP, ou null si le réseau a échoué. */
async function attempt(
  token: string,
  fetchImpl: typeof fetch,
): Promise<{ status: number; message: string } | null> {
  try {
    const res = await fetchImpl(
      `https://api.github.com/repos/${PROBE_REPO}/actions/workflows/${PROBE_WORKFLOW}/dispatches`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/vnd.github+json",
          "X-GitHub-Api-Version": "2022-11-28",
          "User-Agent": "movespot-probe-scheduler",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ ref: PROBE_REF }),
      },
    );
    // Seul le message d'erreur de GitHub est conservé (il ne contient jamais le jeton).
    let message = "";
    if (res.status !== 204) {
      try {
        const body = (await res.json()) as { message?: unknown };
        if (typeof body.message === "string") message = body.message.slice(0, 200);
      } catch {
        // corps absent ou non JSON : le code HTTP suffit
      }
    }
    return { status: res.status, message };
  } catch {
    return null;
  }
}

/**
 * Déclenche la sonde. Une seule nouvelle tentative, et seulement pour une erreur serveur (5xx) ou
 * réseau ; un refus d'authentification, de droits ou de requête est définitif et signalé tel quel.
 */
export async function dispatchProbe(
  env: ProbeDispatchEnv,
  fetchImpl: typeof fetch = fetch,
  sleep: (ms: number) => Promise<void> = sleepMs,
): Promise<DispatchResult> {
  const token = env.GITHUB_DISPATCH_TOKEN?.trim();
  if (!token) return { ok: false, reason: "secret GITHUB_DISPATCH_TOKEN manquant" };

  let last = await attempt(token, fetchImpl);
  if (last === null || last.status >= 500) {
    await sleep(2_000);
    last = await attempt(token, fetchImpl);
  }

  if (last === null) return { ok: false, reason: "GitHub injoignable (erreur réseau)" };
  if (last.status === 204) return { ok: true };
  return {
    ok: false,
    reason: `GitHub a répondu ${last.status}${last.message ? ` : ${last.message}` : ""}`,
  };
}
