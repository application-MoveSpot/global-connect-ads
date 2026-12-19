import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";

const VAPID_PUBLIC_KEY = Deno.env.get("VAPID_PUBLIC_KEY") ?? "";
const VAPID_PRIVATE_KEY = Deno.env.get("VAPID_PRIVATE_KEY") ?? "";
const VAPID_SUBJECT = Deno.env.get("VAPID_SUBJECT") ?? "mailto:contact@movespot.fr";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
// INTERNAL_PUSH_SECRET prend le dessus sur INTERNAL_FUNCTION_SECRET si défini
const INTERNAL_SECRET =
  Deno.env.get("INTERNAL_PUSH_SECRET") ?? Deno.env.get("INTERNAL_FUNCTION_SECRET") ?? "";

if (VAPID_PUBLIC_KEY && VAPID_PRIVATE_KEY) {
  webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
}

// Admin client — uniquement pour les lectures DB internes (push_subscriptions, user_roles…)
const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

type PushPayload = { title: string; body?: string; url?: string };

// ─── Validation ───────────────────────────────────────────────────────────────

/** Accepte uniquement les chemins relatifs ou les URLs move-spot.com (anti-phishing). */
function isSafeUrl(url: string | undefined): boolean {
  if (url === undefined || url === null) return true;
  if (url.startsWith("/")) return true;
  try {
    const { protocol, hostname } = new URL(url);
    return (
      protocol === "https:" && (hostname === "move-spot.com" || hostname.endsWith(".move-spot.com"))
    );
  } catch {
    return false;
  }
}

/** Tronque et retire les caractères de contrôle. */
function sanitize(s: unknown, max: number): string | undefined {
  if (typeof s !== "string") return undefined;
  return (
    s
      .slice(0, max)
      .replace(/[\u0000-\u001F\u007F]/g, "")
      .trim() || undefined
  );
}

// ─── Auth ─────────────────────────────────────────────────────────────────────

type AuthResult =
  | { ok: true; kind: "internal" }
  | { ok: true; kind: "user"; userId: string }
  | { ok: false; status: 401 | 403 };

/**
 * Résout l'identité de l'appelant.
 *
 * Priorité :
 * 1. x-internal-secret ou Authorization: Bearer <SERVICE_ROLE_KEY | INTERNAL_SECRET>
 *    → accès complet (appels depuis d'autres Edge Functions ou triggers Supabase)
 * 2. Authorization: Bearer <JWT utilisateur>
 *    → accès limité (l'appelant s'envoie à lui-même, ou est admin)
 * 3. Toute autre requête → 401
 */
async function resolveAuth(req: Request): Promise<AuthResult> {
  const authHeader = req.headers.get("Authorization") ?? "";
  const internalHdr = req.headers.get("x-internal-secret") ?? "";
  const bearer = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : authHeader;

  // — Vérification secret interne —
  const validInternal = [SERVICE_ROLE_KEY, INTERNAL_SECRET].filter(Boolean);
  if (
    validInternal.length &&
    (validInternal.includes(bearer) || validInternal.includes(internalHdr))
  ) {
    return { ok: true, kind: "internal" };
  }

  // — Vérification JWT utilisateur —
  if (!authHeader) return { ok: false, status: 401 };

  const userClient = createClient(SUPABASE_URL, ANON_KEY, {
    global: { headers: { Authorization: authHeader } },
  });
  const {
    data: { user },
    error,
  } = await userClient.auth.getUser();
  if (error || !user) return { ok: false, status: 401 };

  return { ok: true, kind: "user", userId: user.id };
}

/** Vérifie si un userId est admin dans user_roles. */
async function isAdmin(userId: string): Promise<boolean> {
  const { data } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  return !!data;
}

// ─── Core push ────────────────────────────────────────────────────────────────

async function sendToUser(userId: string, payload: PushPayload) {
  if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) return;

  const { data: subs } = await supabase
    .from("push_subscriptions")
    .select("endpoint, p256dh, auth")
    .eq("user_id", userId);

  if (!subs?.length) return;

  const serialized = JSON.stringify({ ...payload, tag: "movespot" });

  await Promise.allSettled(
    subs.map((sub: { endpoint: string; p256dh: string; auth: string }) =>
      webpush
        .sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          serialized,
        )
        .catch(async (err: { statusCode?: number }) => {
          if (err.statusCode === 410) {
            await supabase.from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
          }
        }),
    ),
  );
}

// ─── Helpers DB ───────────────────────────────────────────────────────────────

async function getOwnerUserId(ownerId: string): Promise<string | null> {
  const { data } = await supabase
    .from("owner_profiles")
    .select("user_id")
    .eq("id", ownerId)
    .maybeSingle();
  return (data as { user_id?: string } | null)?.user_id ?? null;
}

async function getCertifiedInstallerUserIds(): Promise<string[]> {
  const { data } = await supabase
    .from("payee_profiles")
    .select("user_id")
    .in("kind", ["installer", "both"])
    .eq("certification_status", "certified");
  return (data as Array<{ user_id: string }> | null)?.map((r) => r.user_id) ?? [];
}

async function getAdminUserIds(): Promise<string[]> {
  const { data } = await supabase.from("user_roles").select("user_id").eq("role", "admin");
  return (data as Array<{ user_id: string }> | null)?.map((r) => r.user_id) ?? [];
}

// ─── Handler ──────────────────────────────────────────────────────────────────

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "authorization, x-internal-secret, content-type",
      },
    });
  }

  if (req.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405 });
  }

  // ── Résolution identité ──────────────────────────────────────────────────
  const auth = await resolveAuth(req);
  if (!auth.ok) {
    return new Response(
      JSON.stringify({ error: auth.status === 401 ? "Unauthorized" : "Forbidden" }),
      {
        status: auth.status,
        headers: { "Content-Type": "application/json" },
      },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return new Response("Bad JSON", { status: 400 });
  }

  try {
    // ── Push direct : { userId, title, body?, url? } ─────────────────────
    if (typeof body.userId === "string" && typeof body.title === "string") {
      const targetUserId = body.userId;

      // Les appels internes ont accès complet ; les JWT utilisateur ne peuvent
      // envoyer qu'à eux-mêmes ou s'ils sont admin.
      if (auth.kind === "user") {
        const selfTarget = auth.userId === targetUserId;
        if (!selfTarget && !(await isAdmin(auth.userId))) {
          return new Response(JSON.stringify({ error: "Forbidden" }), {
            status: 403,
            headers: { "Content-Type": "application/json" },
          });
        }
      }

      // Validation/sanitisation
      const title = sanitize(body.title, 150);
      if (!title)
        return new Response(JSON.stringify({ error: "title requis" }), {
          status: 400,
          headers: { "Content-Type": "application/json" },
        });

      const pushBody = sanitize(body.body, 300);
      const rawUrl = typeof body.url === "string" ? body.url : undefined;
      if (rawUrl !== undefined && !isSafeUrl(rawUrl)) {
        return new Response(JSON.stringify({ error: "url invalide" }), {
          status: 400,
          headers: { "Content-Type": "application/json" },
        });
      }
      const url = rawUrl;

      await sendToUser(targetUserId, { title, body: pushBody, url });
      return new Response(JSON.stringify({ ok: true }), {
        headers: { "Content-Type": "application/json" },
      });
    }

    // ── Webhook DB : { type, table, record, old_record } ─────────────────
    // Les webhooks DB doivent toujours être appelés avec un secret interne.
    if (auth.kind !== "internal") {
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403,
        headers: { "Content-Type": "application/json" },
      });
    }

    const table = body.table as string | undefined;
    const type = body.type as string | undefined;
    const record = (body.record ?? {}) as Record<string, unknown>;
    const oldRecord = (body.old_record ?? {}) as Record<string, unknown>;

    if (table === "campaign_requests" && type === "INSERT") {
      const vehicleId = record.vehicle_id as string | undefined;
      if (vehicleId) {
        const { data: v } = await supabase
          .from("vehicles")
          .select("owner_id")
          .eq("id", vehicleId)
          .maybeSingle();
        const ownerId = (v as { owner_id?: string } | null)?.owner_id;
        if (ownerId) {
          const userId = await getOwnerUserId(ownerId);
          if (userId) {
            const company = record.company as string | undefined;
            await sendToUser(userId, {
              title: "Nouvelle demande de campagne",
              body: company ? `${company} souhaite louer un espace publicitaire.` : undefined,
              url: "/proprietaire",
            });
          }
        }
      }
    }

    if (table === "campaign_requests" && type === "UPDATE") {
      const newStatus = record.status as string | undefined;
      const prevStatus = oldRecord.status as string | undefined;

      if (newStatus === "approved" && prevStatus !== "approved") {
        const installerIds = await getCertifiedInstallerUserIds();
        await Promise.allSettled(
          installerIds.map((uid) =>
            sendToUser(uid, {
              title: "Nouvelle mission disponible !",
              body: "Une mission d'installation est disponible dans votre espace.",
              url: "/chauffeur/espace",
            }),
          ),
        );
      }

      const newInstallStatus = record.installation_status as string | undefined;
      const prevInstallStatus = oldRecord.installation_status as string | undefined;
      if (newInstallStatus === "pending_approval" && prevInstallStatus !== "pending_approval") {
        const adminIds = await getAdminUserIds();
        await Promise.allSettled(
          adminIds.map((uid) =>
            sendToUser(uid, {
              title: "Photos à valider",
              body: "Un installateur a soumis des photos d'installation.",
              url: "/admin",
            }),
          ),
        );
      }
    }

    if (table === "brief_proposals" && type === "UPDATE") {
      const newStatus = record.status as string | undefined;
      const prevStatus = oldRecord.status as string | undefined;
      if (newStatus !== prevStatus && (newStatus === "accepted" || newStatus === "rejected")) {
        const ownerId = record.owner_id as string | undefined;
        if (ownerId) {
          const userId = await getOwnerUserId(ownerId);
          if (userId) {
            await sendToUser(userId, {
              title: newStatus === "accepted" ? "Proposition acceptée !" : "Proposition refusée",
              body:
                newStatus === "accepted"
                  ? "Un annonceur a accepté votre proposition."
                  : "Un annonceur a refusé votre proposition.",
              url: "/proprietaire/briefs",
            });
          }
        }
      }
    }

    if (table === "payee_profiles" && type === "UPDATE") {
      const newCertif = record.certification_status as string | undefined;
      const prevCertif = oldRecord.certification_status as string | undefined;
      if (newCertif !== prevCertif && (newCertif === "certified" || newCertif === "rejected")) {
        const userId = record.user_id as string | undefined;
        if (userId) {
          await sendToUser(userId, {
            title: newCertif === "certified" ? "Certification validée !" : "Certification refusée",
            body:
              newCertif === "certified"
                ? "Vous êtes maintenant certifié MoveSpot."
                : "Votre certification a été refusée. Consultez les notes.",
            url: "/chauffeur/espace",
          });
        }
      }
    }

    if (table === "vehicles" && type === "UPDATE") {
      const newStatus = record.status as string | undefined;
      const prevStatus = oldRecord.status as string | undefined;
      if (newStatus !== prevStatus && (newStatus === "approved" || newStatus === "rejected")) {
        const ownerId = record.owner_id as string | undefined;
        if (ownerId) {
          const userId = await getOwnerUserId(ownerId);
          if (userId) {
            const name = record.name as string | undefined;
            await sendToUser(userId, {
              title: newStatus === "approved" ? "Véhicule approuvé !" : "Véhicule refusé",
              body: name
                ? newStatus === "approved"
                  ? `${name} est maintenant visible par les annonceurs.`
                  : `${name} n'a pas été approuvé. Consultez les notes.`
                : undefined,
              url: "/proprietaire",
            });
          }
        }
      }
    }
  } catch (err) {
    console.error("send-push error:", err);
  }

  return new Response(JSON.stringify({ ok: true }), {
    headers: { "Content-Type": "application/json" },
  });
});
