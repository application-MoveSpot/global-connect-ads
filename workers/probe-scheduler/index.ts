import { dispatchProbe, type ProbeDispatchEnv } from "../../src/lib/monitoring/dispatch-probe.ts";

// Types minimaux : évite d'ajouter @cloudflare/workers-types pour un Worker de quelques lignes.
type ExecutionContextLike = { waitUntil(promise: Promise<unknown>): void };

/**
 * Worker sans adresse publique (workers_dev désactivé) : il ne fait que réagir à son
 * déclencheur planifié, toutes les 15 minutes, et lancer la sonde sur GitHub.
 */
export default {
  async scheduled(_event: unknown, env: ProbeDispatchEnv, ctx: ExecutionContextLike) {
    ctx.waitUntil(
      dispatchProbe(env).then((result) => {
        // Lever l'erreur la fait apparaître comme échec dans les journaux et statistiques Cloudflare.
        if (!result.ok) throw new Error(`Sonde non déclenchée : ${result.reason}`);
      }),
    );
  },
};
