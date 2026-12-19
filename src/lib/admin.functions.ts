import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { requireAdminMFA } from "@/integrations/supabase/admin-auth-middleware";
import { getAiGatewayFetchConfig } from "@/lib/ai/ai-gateway.server";

// ============ Onglet Briefs & Campagnes ============
export const adminListBriefsAndCampaigns = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth, requireAdminMFA])
  .handler(async ({ context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Accès réservé aux administrateurs");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const [{ data: briefs }, { data: campaigns }] = await Promise.all([
      supabaseAdmin
        .from("advertiser_briefs")
        .select(
          "id, title, description, zones, zone_area_km2, start_date, end_date, days_count, budget_max, status, creative_files, created_at",
        )
        .order("created_at", { ascending: false })
        .limit(100),
      supabaseAdmin
        .from("campaign_requests")
        .select(
          "id, spot_name, company, email, status, payment_status, total_price, start_date, end_date, days_count, zone_area_km2, creative_files, created_at, installation_photos, installation_status, installation_notes, installation_reviewed_at",
        )
        .order("created_at", { ascending: false })
        .limit(100),
    ]);

    return { briefs: briefs ?? [], campaigns: campaigns ?? [] };
  });

export const adminApproveCampaign = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth, requireAdminMFA])
  .validator((d: unknown) =>
    z
      .object({
        campaignRequestId: z.string().uuid(),
        approve: z.boolean().default(true),
        notes: z.string().max(500).optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Accès réservé aux administrateurs");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Vérification assurance — bloque seulement sur erreur DB, pas sur count=0
    // (count=0 = aucun véhicule/poseur vérifié pour l'instant, ce n'est pas une raison de bloquer)
    if (data.approve) {
      const [{ error: driversError }, { error: installersError }] = await Promise.all([
        supabaseAdmin
          .from("vehicles")
          .select("id", { count: "exact", head: true })
          .eq("auto_insurance_verified", true)
          .eq("status", "approved"),
        supabaseAdmin
          .from("payee_profiles")
          .select("id", { count: "exact", head: true })
          .eq("rcpro_verified", true)
          .eq("certification_status", "certified"),
      ]);
      if (driversError)
        throw new Error(`Erreur DB vérification assurance : ${driversError.message}`);
      if (installersError)
        throw new Error(`Erreur DB vérification RC Pro : ${installersError.message}`);
    }

    const adminNotes = data.approve
      ? "✅ Visuel et zone de ciblage approuvés par MoveSpot — recherche de chauffeurs lancée."
      : data.notes?.trim() || "⛔ Visuel ou zone refusés par MoveSpot.";

    const { data: campaign, error } = await supabaseAdmin
      .from("campaign_requests")
      .update({
        status: data.approve ? "approved" : "rejected",
        owner_response: data.approve ? "approved" : "rejected",
        admin_notes: adminNotes,
      })
      .eq("id", data.campaignRequestId)
      .select("spot_name, company, email, start_date, end_date, total_price, user_id")
      .single();
    if (error || !campaign) throw new Error(error?.message ?? "Campagne introuvable");

    const fmtDate = (d: string | null) => (d ? new Date(d).toLocaleDateString("fr-FR") : undefined);
    const { sendAppEmailSafe } = await import("@/lib/email/send.server");
    const { sendWebPushToUser } = await import("@/lib/notifications/push-send.server");

    if (data.approve) {
      // Email annonceur — campagne approuvée
      if (campaign.email) {
        sendAppEmailSafe({
          templateName: "campaign-approved",
          recipientEmail: campaign.email,
          templateData: {
            company: campaign.company,
            spotName: campaign.spot_name,
            startDate: fmtDate(campaign.start_date),
            endDate: fmtDate(campaign.end_date),
            totalPrice:
              campaign.total_price != null
                ? Number(campaign.total_price).toLocaleString("fr-FR", {
                    style: "currency",
                    currency: "EUR",
                  })
                : undefined,
            paymentUrl: "https://move-spot.com/advertiser",
          },
        }).catch((e) => console.error("campaign-approved email failed", e));
      }
      // Push annonceur — campagne approuvée
      if (campaign.user_id) {
        sendWebPushToUser(campaign.user_id as string, {
          title: "Campagne approuvée ! 🎉",
          body: campaign.spot_name
            ? `${campaign.spot_name} est validée — procédez au paiement pour la lancer.`
            : "Votre campagne est validée — procédez au paiement.",
          url: "/advertiser",
        }).catch(() => {});
      }
      // Notifie les poseurs certifiés
      notifyCertifiedInstallers(campaign).catch((e) =>
        console.error("notifyCertifiedInstallers failed", e),
      );
      // Notifie les prestataires actifs (covering, vidéo, graphisme)
      notifyActiveProviders(campaign).catch((e) =>
        console.error("notifyActiveProviders failed", e),
      );
    } else {
      // Email annonceur — campagne refusée
      if (campaign.email) {
        sendAppEmailSafe({
          templateName: "campaign-rejected",
          recipientEmail: campaign.email,
          templateData: {
            company: campaign.company,
            spotName: campaign.spot_name,
            reason: adminNotes,
            newCampaignUrl: "https://move-spot.com/",
          },
        }).catch((e) => console.error("campaign-rejected email failed", e));
      }
      // Push annonceur — campagne refusée
      if (campaign.user_id) {
        sendWebPushToUser(campaign.user_id as string, {
          title: "Campagne non approuvée",
          body: "Consultez les notes de l'équipe MoveSpot pour corriger votre demande.",
          url: "/advertiser",
        }).catch(() => {});
      }
    }

    return { ok: true };
  });

async function notifyCertifiedInstallers(campaign: {
  spot_name: string;
  company: string;
  start_date: string | null;
  end_date: string | null;
}) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: installers } = await supabaseAdmin
    .from("payee_profiles")
    .select("user_id, full_name")
    .in("kind", ["installer", "both"])
    .eq("certification_status", "certified");
  if (!installers?.length) return;

  const { sendAppEmailSafe } = await import("@/lib/email/send.server");
  const fmtDate = (d: string | null) => (d ? new Date(d).toLocaleDateString("fr-FR") : undefined);

  await Promise.all(
    installers.map(async (installer) => {
      const { data: userRow } = await supabaseAdmin.auth.admin.getUserById(installer.user_id);
      const email = userRow?.user?.email;
      if (!email) return;
      await sendAppEmailSafe({
        templateName: "installation-job-available",
        recipientEmail: email,
        templateData: {
          fullName: installer.full_name,
          spotName: campaign.spot_name,
          company: campaign.company,
          startDate: fmtDate(campaign.start_date),
          endDate: fmtDate(campaign.end_date),
          spaceUrl: "https://move-spot.com/chauffeur/espace",
        },
      });
    }),
  );
}

async function notifyActiveProviders(campaign: {
  spot_name: string;
  company: string;
  start_date: string | null;
  end_date: string | null;
}) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: providers } = await supabaseAdmin
    .from("provider_profiles")
    .select("user_id, full_name")
    .eq("stripe_subscription_status", "active");
  if (!providers?.length) return;

  const { sendAppEmailSafe } = await import("@/lib/email/send.server");
  const { sendWebPushToUser } = await import("@/lib/notifications/push-send.server");
  const fmtDate = (d: string | null) => (d ? new Date(d).toLocaleDateString("fr-FR") : undefined);

  await Promise.allSettled(
    (providers as Array<{ user_id: string; full_name: string | null }>).map(async (provider) => {
      const { data: userRow } = await supabaseAdmin.auth.admin.getUserById(provider.user_id);
      const email = userRow?.user?.email;
      await Promise.allSettled([
        email
          ? sendAppEmailSafe({
              templateName: "campaign-opportunity",
              recipientEmail: email,
              templateData: {
                fullName: provider.full_name ?? undefined,
                spotName: campaign.spot_name,
                company: campaign.company,
                startDate: fmtDate(campaign.start_date),
                endDate: fmtDate(campaign.end_date),
                profileUrl: "https://move-spot.com/prestataire",
              },
            })
          : Promise.resolve(),
        sendWebPushToUser(provider.user_id, {
          title: "🎯 Nouvelle opportunité de prestation",
          body: campaign.spot_name
            ? `La campagne « ${campaign.spot_name} » peut nécessiter vos services.`
            : "Une nouvelle campagne est disponible sur MoveSpot.",
          url: "/provider",
        }),
      ]);
    }),
  );
}

export const adminApproveBrief = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth, requireAdminMFA])
  .validator((d: unknown) =>
    z
      .object({
        briefId: z.string().uuid(),
        approve: z.boolean().default(true),
        notes: z.string().max(500).optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Accès réservé aux administrateurs");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Vérification assurance — bloque seulement sur erreur DB, pas sur count=0
    if (data.approve) {
      const [{ error: driversError }, { error: installersError }] = await Promise.all([
        supabaseAdmin
          .from("vehicles")
          .select("id", { count: "exact", head: true })
          .eq("auto_insurance_verified", true)
          .eq("status", "approved"),
        supabaseAdmin
          .from("payee_profiles")
          .select("id", { count: "exact", head: true })
          .eq("rcpro_verified", true)
          .eq("certification_status", "certified"),
      ]);
      if (driversError)
        throw new Error(`Erreur DB vérification assurance : ${driversError.message}`);
      if (installersError)
        throw new Error(`Erreur DB vérification RC Pro : ${installersError.message}`);
    }

    const { data: brief, error } = await supabaseAdmin
      .from("advertiser_briefs")
      .update({ status: data.approve ? "open" : "cancelled" })
      .eq("id", data.briefId)
      .select("advertiser_id, title")
      .single();
    if (error) throw new Error(error.message);

    // advertiser_briefs.advertiser_id référence directement auth.users — pas de jointure possible
    const briefUserId = (brief as { advertiser_id?: string })?.advertiser_id ?? null;

    // Push + Email annonceur — décision brief (fire-and-forget)
    if (briefUserId) {
      const { sendAppEmailSafe } = await import("@/lib/email/send.server");
      const { sendWebPushToUser } = await import("@/lib/notifications/push-send.server");
      const bTitle = (brief as { title?: string }).title ?? "Votre brief";
      sendWebPushToUser(briefUserId, {
        title: data.approve ? "Brief approuvé ✅" : "Brief non approuvé ❌",
        body: data.approve
          ? `${bTitle} est maintenant visible par les propriétaires de flotte MoveSpot.`
          : `${bTitle} n'a pas été approuvé — consultez le motif dans votre espace annonceur.`,
        url: "/annonceur",
        tag: `brief-decision-${data.briefId}`,
      }).catch(() => {});
      supabaseAdmin.auth.admin
        .getUserById(briefUserId)
        .then(({ data: u }) => {
          if (u?.user?.email) {
            sendAppEmailSafe({
              templateName: "brief-decision",
              recipientEmail: u.user.email,
              idempotencyKey: `brief-decision-${data.briefId}`,
              templateData: {
                briefTitle: (brief as { title?: string }).title ?? "votre brief",
                approved: data.approve,
                reason: data.approve ? undefined : data.notes?.trim() || undefined,
                dashboardUrl: "https://move-spot.com/advertiser",
              },
            }).catch((e) => console.error("brief-decision email failed", e));
          }
        })
        .catch((e) => console.error("brief-decision email lookup failed", e));
    }

    return { ok: true };
  });

// ============ Onglet Certifications Poseurs ============
export const adminListPoseurs = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth, requireAdminMFA])
  .handler(async ({ context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Accès réservé aux administrateurs");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data } = await supabaseAdmin
      .from("payee_profiles")
      .select(
        "id, user_id, kind, full_name, phone, city, siret, siret_denomination, vehicle_kind, vehicle_plate, status, certification_status, certification_notes, stripe_payouts_enabled, created_at, rcpro_verified, rcpro_doc_url, rcpro_expires_at",
      )
      .order("created_at", { ascending: false })
      .limit(200);
    return { poseurs: data ?? [] };
  });

export const adminCertifyPoseur = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth, requireAdminMFA])
  .validator((d: unknown) =>
    z
      .object({
        payeeProfileId: z.string().uuid(),
        certified: z.boolean().default(true),
        notes: z.string().max(500).optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Accès réservé aux administrateurs");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const certNotes =
      data.notes ??
      (data.certified
        ? "🏅 Garage certifié manuellement par MoveSpot."
        : "⛔ Certification refusée par MoveSpot.");
    const { data: poseur, error } = await supabaseAdmin
      .from("payee_profiles")
      .update({
        certification_status: data.certified ? "certified" : "rejected",
        certification_notes: certNotes,
        status: data.certified ? "approved" : "rejected",
      })
      .eq("id", data.payeeProfileId)
      .select("user_id, full_name")
      .single();
    if (error) throw new Error(error.message);

    // Push + Email poseur — décision certification (fire-and-forget)
    if (poseur?.user_id) {
      const { sendAppEmailSafe } = await import("@/lib/email/send.server");
      const { sendWebPushToUser } = await import("@/lib/notifications/push-send.server");
      const pName = (poseur as { full_name?: string }).full_name;
      sendWebPushToUser(poseur.user_id as string, {
        title: data.certified ? "Certification validée 🏅" : "Certification refusée ❌",
        body: data.certified
          ? `${pName ? `Félicitations ${pName} !` : "Félicitations !"} Vous êtes maintenant certifié MoveSpot.`
          : `Votre dossier de certification n'a pas été accepté — consultez le motif dans votre espace.`,
        url: "/prestataire",
        tag: `poseur-certification-${data.payeeProfileId}`,
      }).catch(() => {});
      supabaseAdmin.auth.admin
        .getUserById(poseur.user_id as string)
        .then(({ data: u }) => {
          if (u?.user?.email) {
            sendAppEmailSafe({
              templateName: "payee-certification",
              recipientEmail: u.user.email,
              idempotencyKey: `poseur-certification-${data.payeeProfileId}`,
              templateData: {
                fullName: (poseur as { full_name?: string }).full_name ?? undefined,
                certified: data.certified,
                notes: data.certified ? undefined : certNotes,
                spaceUrl: "https://move-spot.com/prestataire",
              },
            }).catch((e) => console.error("payee-certification email failed", e));
          }
        })
        .catch((e) => console.error("payee-certification email lookup failed", e));
    }

    return { ok: true };
  });

// ============ Onglet Suivi Flotte ============
export const adminFleetLatestPositions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth, requireAdminMFA])
  .handler(async ({ context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Accès réservé aux administrateurs");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const today = new Date().toISOString().slice(0, 10);

    const { data: campaigns } = await supabaseAdmin
      .from("campaign_requests")
      .select("id, spot_name, company, vehicle_id")
      .eq("status", "approved")
      .lte("start_date", today)
      .gte("end_date", today)
      .limit(200);

    const active = campaigns ?? [];
    if (active.length === 0) return { points: [] as FleetPoint[] };

    const { data: positions } = await supabaseAdmin
      .from("vehicle_positions")
      .select("campaign_request_id, vehicle_id, lat, lng, speed, heading, recorded_at")
      .in(
        "campaign_request_id",
        active.map((c) => c.id),
      )
      .order("recorded_at", { ascending: false })
      .limit(4000);

    const byVehicle = new Map<string, FleetPoint>();
    for (const p of positions ?? []) {
      if (byVehicle.has(p.vehicle_id)) continue;
      const camp = active.find((c) => c.id === p.campaign_request_id);
      byVehicle.set(p.vehicle_id, {
        vehicleId: p.vehicle_id,
        campaignId: p.campaign_request_id,
        campaignName: camp?.spot_name ?? null,
        company: camp?.company ?? null,
        lat: p.lat,
        lng: p.lng,
        speed: p.speed,
        recordedAt: p.recorded_at,
      });
    }

    return { points: Array.from(byVehicle.values()) };
  });

export type FleetPoint = {
  vehicleId: string;
  campaignId: string | null;
  campaignName: string | null;
  company: string | null;
  lat: number;
  lng: number;
  speed: number | null;
  recordedAt: string;
};

export const adminSendStripeReminder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth, requireAdminMFA])
  .validator((d: unknown) => z.object({ payeeProfileId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Accès réservé aux administrateurs");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: payee } = await supabaseAdmin
      .from("payee_profiles")
      .select("user_id, full_name")
      .eq("id", data.payeeProfileId)
      .single();
    if (!payee) throw new Error("Prestataire introuvable");

    const { data: userRow } = await supabaseAdmin.auth.admin.getUserById(payee.user_id);
    const email = userRow?.user?.email;
    if (!email) throw new Error("Email introuvable pour ce prestataire");

    const { sendAppEmailSafe } = await import("@/lib/email/send.server");
    await sendAppEmailSafe({
      templateName: "stripe-reminder",
      recipientEmail: email,
      idempotencyKey: `stripe-reminder-${data.payeeProfileId}-${new Date().toISOString().slice(0, 10)}`,
      templateData: {
        fullName: payee.full_name,
        spaceUrl: "https://move-spot.com/chauffeur/espace",
      },
    });

    return { ok: true };
  });

// ============ Onglet Poses à valider ============
export const adminListInstallations = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth, requireAdminMFA])
  .handler(async ({ context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Accès réservé aux administrateurs");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data } = await supabaseAdmin
      .from("campaign_requests")
      .select(
        "id, spot_name, company, email, start_date, end_date, status, payment_status, installation_photos, installation_status, installation_notes, installation_reviewed_at, pose_fee_cents, pose_payout_status, pose_stripe_transfer_id, pose_installer_user_id, installation_impossible_reason, installation_impossible_photos, installation_impossible_at, created_at",
      )
      .or(
        "installation_photos.not.is.null,installation_status.eq.impossible,installation_status.eq.pending_approval",
      )
      .order("created_at", { ascending: false })
      .limit(200);
    return { installations: data ?? [] };
  });

// ============ Onglet Déposes à valider ============
export const adminListDeposePending = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth, requireAdminMFA])
  .handler(async ({ context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Accès réservé aux administrateurs");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data } = await supabaseAdmin
      .from("campaign_requests")
      .select(
        "id, spot_name, company, email, start_date, end_date, depose_photos, depose_status, depose_notes, depose_reviewed_at, depose_fee_cents, depose_payout_status, depose_stripe_transfer_id, depose_installer_user_id, created_at",
      )
      .not("depose_photos", "is", null)
      .order("end_date", { ascending: true })
      .limit(200);
    return { depositions: data ?? [] };
  });

// ============ Onglet Comptes Stripe inactifs ============
export const adminListInactiveStripeAccounts = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth, requireAdminMFA])
  .handler(async ({ context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Accès réservé aux administrateurs");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

    // Comptes avec Stripe démarré mais onboarding incomplet
    const { data: incomplete } = await supabaseAdmin
      .from("payee_profiles")
      .select(
        "id, user_id, kind, full_name, phone, city, stripe_account_id, stripe_charges_enabled, stripe_payouts_enabled, status, created_at",
      )
      .not("stripe_account_id", "is", null)
      .or("stripe_charges_enabled.eq.false,stripe_payouts_enabled.eq.false")
      .order("created_at", { ascending: false })
      .limit(200);

    // Comptes inscrits depuis > 30 jours sans jamais démarrer Stripe
    const { data: neverStarted } = await supabaseAdmin
      .from("payee_profiles")
      .select(
        "id, user_id, kind, full_name, phone, city, stripe_account_id, stripe_charges_enabled, stripe_payouts_enabled, status, created_at",
      )
      .is("stripe_account_id", null)
      .lt("created_at", thirtyDaysAgo)
      .order("created_at", { ascending: false })
      .limit(200);

    return {
      incomplete: incomplete ?? [],
      neverStarted: neverStarted ?? [],
    };
  });

export const adminReviewInstallation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth, requireAdminMFA])
  .validator((d: unknown) =>
    z
      .object({
        campaignRequestId: z.string().uuid(),
        approve: z.boolean(),
        notes: z.string().max(500).optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Accès réservé aux administrateurs");
    if (!data.approve && !data.notes?.trim()) {
      throw new Error("Un motif de refus est obligatoire");
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("campaign_requests")
      .update({
        installation_status: data.approve ? "approved" : "rejected",
        installation_notes: data.approve
          ? (data.notes ?? "✅ Pose conforme validée par MoveSpot.")
          : data.notes!,
        installation_reviewed_at: new Date().toISOString(),
      })
      .eq("id", data.campaignRequestId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminReviewDepose = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth, requireAdminMFA])
  .validator((d: unknown) =>
    z
      .object({
        campaignRequestId: z.string().uuid(),
        approve: z.boolean(),
        notes: z.string().max(500).optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Accès réservé aux administrateurs");
    if (!data.approve && !data.notes?.trim()) {
      throw new Error("Un motif de refus est obligatoire");
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("campaign_requests")
      .update({
        depose_status: data.approve ? "approved" : "rejected",
        depose_notes: data.approve
          ? (data.notes ?? "✅ Dépose conforme validée par MoveSpot.")
          : data.notes!,
        depose_reviewed_at: new Date().toISOString(),
      })
      .eq("id", data.campaignRequestId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// ============ Onglet Véhicules ============
export const adminListVehicles = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth, requireAdminMFA])
  .handler(async ({ context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Accès réservé aux administrateurs");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data } = await supabaseAdmin
      .from("vehicles")
      .select(
        "id, name, type, condition, status, zones, price_per_day, km_per_day, surface_m2, photos, description, ai_verification, admin_notes, created_at, owner_id, auto_insurance_verified, auto_insurance_doc_url, auto_insurance_expires_at",
      )
      .order("created_at", { ascending: false })
      .limit(200);
    const toSignedUrl = async (p: string): Promise<string> => {
      let path = p;
      if (p.includes("/storage/v1/object/public/vehicle-photos/")) {
        path = p.split("/storage/v1/object/public/vehicle-photos/")[1];
      } else if (p.startsWith("http")) {
        return p;
      }
      const { data: signed } = await supabaseAdmin.storage
        .from("vehicle-photos")
        .createSignedUrl(path, 300);
      return signed?.signedUrl ?? "";
    };
    const vehicles = await Promise.all(
      (data ?? []).map(async (v: any) => ({
        ...v,
        photos: (await Promise.all(((v.photos ?? []) as string[]).map(toSignedUrl))).filter(
          Boolean,
        ),
      })),
    );
    return { vehicles };
  });

export const adminReviewVehicle = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth, requireAdminMFA])
  .validator((d: unknown) =>
    z
      .object({
        vehicleId: z.string().uuid(),
        approve: z.boolean(),
        notes: z.string().max(500).optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Accès réservé aux administrateurs");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const adminNotes =
      data.notes ??
      (data.approve ? "✅ Véhicule approuvé par MoveSpot." : "⛔ Véhicule refusé par MoveSpot.");
    const { data: vehicle, error } = await supabaseAdmin
      .from("vehicles")
      .update({
        status: data.approve ? "approved" : "rejected",
        admin_notes: adminNotes,
      })
      .eq("id", data.vehicleId)
      .select("owner_id, name, owner_profiles!inner(user_id)")
      .single();
    if (error) throw new Error(error.message);

    const vehicleUserId =
      (vehicle as unknown as { owner_profiles?: { user_id?: string } })?.owner_profiles?.user_id ??
      null;

    // Push + Email propriétaire — décision véhicule (fire-and-forget)
    if (vehicleUserId) {
      const { sendAppEmailSafe } = await import("@/lib/email/send.server");
      const { sendWebPushToUser } = await import("@/lib/notifications/push-send.server");
      const vName = (vehicle as { name?: string }).name ?? "Votre véhicule";
      sendWebPushToUser(vehicleUserId, {
        title: data.approve ? "Véhicule approuvé ✅" : "Véhicule non approuvé ❌",
        body: data.approve
          ? `${vName} est maintenant visible par les annonceurs MoveSpot.`
          : `${vName} n'a pas été approuvé — consultez le motif dans votre espace.`,
        url: "/proprietaire",
        tag: `vehicle-decision-${data.vehicleId}`,
      }).catch(() => {});
      supabaseAdmin.auth.admin
        .getUserById(vehicleUserId)
        .then(({ data: u }) => {
          if (u?.user?.email) {
            sendAppEmailSafe({
              templateName: "vehicle-status",
              recipientEmail: u.user.email,
              idempotencyKey: `vehicle-decision-${data.vehicleId}`,
              templateData: {
                vehicleName: (vehicle as { name?: string }).name ?? "votre véhicule",
                approved: data.approve,
                reason: data.approve ? undefined : adminNotes,
                dashboardUrl: "https://move-spot.com/proprietaire",
              },
            }).catch((e) => console.error("vehicle-status email failed", e));
          }
        })
        .catch((e) => console.error("vehicle-status email lookup failed", e));
    }

    return { ok: true };
  });

export const adminReAnalyzeVehicle = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth, requireAdminMFA])
  .validator((d: unknown) => z.object({ vehicleId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Accès réservé aux administrateurs");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: vehicle, error } = await supabaseAdmin
      .from("vehicles")
      .select("id, type, condition, surface_m2, km_per_day, price_per_day, photos, description")
      .eq("id", data.vehicleId)
      .single();
    if (error || !vehicle) throw new Error("Véhicule introuvable");
    const apiKey = process.env.LOVABLE_API_KEY ?? process.env.GOOGLE_AI_API_KEY;
    if (!apiKey) throw new Error("LOVABLE_API_KEY manquant");
    const v = vehicle as any;
    const photoUrls: string[] = (
      await Promise.all(
        ((v.photos ?? []) as string[]).slice(0, 3).map(async (p: string) => {
          let path = p;
          if (p.includes("/storage/v1/object/public/vehicle-photos/")) {
            path = p.split("/storage/v1/object/public/vehicle-photos/")[1];
          } else if (p.startsWith("http")) {
            return p;
          }
          const { data: signed } = await supabaseAdmin.storage
            .from("vehicle-photos")
            .createSignedUrl(path, 3600);
          return signed?.signedUrl ?? "";
        }),
      )
    ).filter(Boolean);
    if (photoUrls.length === 0) throw new Error("Aucune photo disponible pour l'analyse");
    const content: Array<Record<string, unknown>> = [
      {
        type: "text",
        text: `Tu es un expert en modération de photos de véhicules pour une plateforme de publicité mobile.

Analyse ces photo(s) de véhicule et effectue DEUX tâches :

1. CORRESPONDANCE : Vérifie que la/les photo(s) correspondent au type déclaré "${v.type}" et à l'état "${v.condition}".
   - Type "taxi" accepte aussi les VTC (berlines propres sans lumineux).
   - Type "voiture" : toute voiture particulière convient.
   - photo_match: "ok" si cohérent, "doubtful" si douteux, "mismatch" si clairement incohérent.

2. DÉTECTION IA : Détecte si la/les photo(s) ont été générées ou retouchées par une IA. Sois STRICT mais JUSTE.
   Indices IA FORTS (si un seul est présent → ai_generated_detected: true) :
   - Textes/inscriptions sur la carrosserie illisibles, garbled ou incohérents (ex: lettres mélangées, mots inventés comme "RENAULTARE.CORNGAS.G01GZ1P" — les IA de diffusion génèrent souvent du faux texte)
   - Plaque d'immatriculation avec caractères illisibles, mélangés ou de format inexistant (plaques françaises: AA-000-AA ; DOM similaires)
   - Artefacts de diffusion : textures anormalement lisses/plastiques, zones bizarrement floues hors bokeh naturel
   - Reflets ou ombres physiquement impossibles
   - Incohérences entre photos : nombre de rayons de roues différent, couleur qui change, badge déformé
   - Watermarks ou signatures IA visibles
   NE classe PAS comme IA une photo nette ou prise en studio sans indice fort.
   Si ai_generated_detected: true → dans ai_generated_notes, explique PRÉCISÉMENT en français l'indice détecté.

Données déclarées :
- Type: ${v.type}
- État: ${v.condition}
- Prix/jour: ${v.price_per_day} €
- Surface: ${v.surface_m2 ?? "n/a"} m²

Réponds UNIQUEMENT en JSON strict :
{
  "photo_match": "ok" | "doubtful" | "mismatch" | "unverified",
  "photo_notes": "commentaire court en français",
  "condition_alert": "alerte si état réel pire que déclaré, sinon null",
  "ai_generated_detected": boolean,
  "ai_generated_notes": "explication précise en français si IA détectée, sinon vide",
  "suggested_price_min": number,
  "suggested_price_max": number,
  "estimated_impressions_per_day": number
}`,
      },
    ];
    const { inlineStorageImage } = await import("@/lib/ai/storage-image.server");
    for (const url of photoUrls) {
      const image = await inlineStorageImage(
        url,
        process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL ?? "",
      );
      content.push({ type: "image_url", image_url: { url: image } });
    }
    const { url: gatewayUrl, headers: gatewayHeaders } = getAiGatewayFetchConfig(apiKey);
    const res = await fetch(gatewayUrl, {
      method: "POST",
      headers: gatewayHeaders,
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [{ role: "user", content }],
        response_format: { type: "json_object" },
        temperature: 0,
      }),
    });
    if (!res.ok) throw new Error(`AI gateway ${res.status}`);
    const json = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
    let parsed: Record<string, unknown> = {};
    try {
      parsed = JSON.parse(json.choices?.[0]?.message?.content ?? "{}");
    } catch {
      /* ignore */
    }
    const aiVerification = {
      photo_match: (parsed.photo_match as string) ?? "unverified",
      photo_notes: String(parsed.photo_notes ?? ""),
      condition_alert: parsed.condition_alert ? String(parsed.condition_alert) : null,
      ai_generated_detected: Boolean(parsed.ai_generated_detected),
      ai_generated_notes: String(parsed.ai_generated_notes ?? ""),
      suggested_price_min: Number(parsed.suggested_price_min ?? 0),
      suggested_price_max: Number(parsed.suggested_price_max ?? 0),
      estimated_impressions_per_day: Number(parsed.estimated_impressions_per_day ?? 0),
      checked_at: new Date().toISOString(),
    };
    await supabaseAdmin
      .from("vehicles")
      .update({ ai_verification: aiVerification })
      .eq("id", data.vehicleId);
    return aiVerification;
  });

// ============ Onglet Analytics ============
export const adminAnalyticsData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth, requireAdminMFA])
  .handler(async ({ context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Accès réservé aux administrateurs");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const since = new Date();
    since.setDate(since.getDate() - 84); // 12 semaines

    const [{ data: briefs }, { data: campaigns }] = await Promise.all([
      supabaseAdmin
        .from("advertiser_briefs")
        .select("created_at")
        .gte("created_at", since.toISOString()),
      supabaseAdmin
        .from("campaign_requests")
        .select("created_at, payment_status")
        .gte("created_at", since.toISOString()),
    ]);

    function toWeekKey(iso: string): string {
      const d = new Date(iso);
      const day = d.getDay();
      const diff = d.getDate() - day + (day === 0 ? -6 : 1);
      const monday = new Date(d);
      monday.setDate(diff);
      return monday.toISOString().slice(0, 10);
    }

    const weeks: Record<string, { briefs: number; campaigns: number }> = {};
    for (let i = 11; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i * 7);
      const key = toWeekKey(d.toISOString());
      weeks[key] = { briefs: 0, campaigns: 0 };
    }

    for (const b of briefs ?? []) {
      const k = toWeekKey(b.created_at as string);
      if (k in weeks) weeks[k].briefs++;
    }
    for (const c of campaigns ?? []) {
      if ((c as { payment_status: string }).payment_status === "paid") {
        const k = toWeekKey((c as { created_at: string }).created_at);
        if (k in weeks) weeks[k].campaigns++;
      }
    }

    return Object.entries(weeks).map(([week, v]) => ({
      week,
      label: new Date(week).toLocaleDateString("fr-FR", { day: "2-digit", month: "short" }),
      briefs: v.briefs,
      campaigns: v.campaigns,
    }));
  });

// ============ Onglet Revenus ============
export const adminRevenueData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth, requireAdminMFA])
  .handler(async ({ context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Accès réservé aux administrateurs");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: campaigns } = await supabaseAdmin
      .from("campaign_requests")
      .select(
        "id, total_price, payment_status, company, spot_name, start_date, end_date, created_at",
      )
      .order("created_at", { ascending: false });

    const all = campaigns ?? [];
    const paid = all.filter((c) => (c as { payment_status: string }).payment_status === "paid");
    const totalRevenue = paid.reduce(
      (s, c) => s + (Number((c as { total_price: number | null }).total_price) || 0),
      0,
    );
    const commission = Math.round(totalRevenue * 0.3 * 100) / 100;
    const avgTicket = paid.length > 0 ? Math.round((totalRevenue / paid.length) * 100) / 100 : 0;
    const conversionRate = all.length > 0 ? Math.round((paid.length / all.length) * 1000) / 10 : 0;

    const months: Record<string, { revenue: number; commission: number; count: number }> = {};
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setDate(1);
      d.setMonth(d.getMonth() - i);
      const key = d.toISOString().slice(0, 7);
      months[key] = { revenue: 0, commission: 0, count: 0 };
    }
    for (const c of paid) {
      const key = (c as { created_at: string }).created_at.slice(0, 7);
      if (key in months) {
        const amount = Number((c as { total_price: number | null }).total_price) || 0;
        months[key].revenue += amount;
        months[key].commission += amount * 0.3;
        months[key].count++;
      }
    }

    const monthly = Object.entries(months).map(([month, v]) => ({
      month,
      label: new Date(month + "-01").toLocaleDateString("fr-FR", {
        month: "short",
        year: "2-digit",
      }),
      revenue: Math.round(v.revenue * 100) / 100,
      commission: Math.round(v.commission * 100) / 100,
      count: v.count,
    }));

    const recentPaid = paid.slice(0, 20).map((c) => {
      const row = c as {
        id: string;
        company: string | null;
        spot_name: string | null;
        total_price: number | null;
        start_date: string | null;
        end_date: string | null;
        created_at: string;
      };
      return {
        id: row.id,
        company: row.company,
        spotName: row.spot_name,
        totalPrice: Number(row.total_price) || 0,
        commission: Math.round((Number(row.total_price) || 0) * 0.3 * 100) / 100,
        startDate: row.start_date,
        endDate: row.end_date,
        createdAt: row.created_at,
      };
    });

    return {
      totalRevenue,
      commission,
      avgTicket,
      conversionRate,
      paidCount: paid.length,
      totalCount: all.length,
      monthly,
      recentPaid,
    };
  });

// ============ Onglet Utilisateurs ============
export type AdminUserRow = {
  user_id: string;
  full_name: string | null;
  role: "advertiser" | "owner" | "provider" | "partner";
  detail: string | null;
  status: string;
  created_at: string;
};

export const adminListUsers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth, requireAdminMFA])
  .handler(async ({ context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Accès réservé aux administrateurs");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const [advRes, ownRes, payRes, parRes] = await Promise.all([
      supabaseAdmin
        .from("advertiser_profiles")
        .select("user_id, full_name, company, account_type, created_at")
        .order("created_at", { ascending: false })
        .limit(300),
      supabaseAdmin
        .from("owner_profiles")
        .select("user_id, full_name, phone, city, created_at")
        .order("created_at", { ascending: false })
        .limit(300),
      supabaseAdmin
        .from("payee_profiles")
        .select("user_id, full_name, kind, certification_status, status, created_at")
        .order("created_at", { ascending: false })
        .limit(300),
      supabaseAdmin
        .from("partner_profiles")
        .select("user_id, full_name, status, created_at")
        .order("created_at", { ascending: false })
        .limit(300),
    ]);

    const users: AdminUserRow[] = [
      ...(advRes.data ?? []).map((u) => ({
        user_id: u.user_id,
        full_name: u.full_name as string | null,
        role: "advertiser" as const,
        detail: ((u as { company?: string | null }).company ??
          (u as { account_type?: string | null }).account_type ??
          null) as string | null,
        status: "active",
        created_at: u.created_at as string,
      })),
      ...(ownRes.data ?? []).map((u) => ({
        user_id: u.user_id,
        full_name: u.full_name as string | null,
        role: "owner" as const,
        detail: ((u as { city?: string | null }).city ??
          (u as { phone?: string | null }).phone ??
          null) as string | null,
        status: "active",
        created_at: u.created_at as string,
      })),
      ...(payRes.data ?? []).map((u) => ({
        user_id: u.user_id,
        full_name: u.full_name as string | null,
        role: "provider" as const,
        detail: `${(u as { kind: string }).kind} — ${(u as { certification_status: string }).certification_status}`,
        status: ((u as { status?: string | null }).status ?? "pending") as string,
        created_at: u.created_at as string,
      })),
      ...(parRes.data ?? []).map((u) => ({
        user_id: u.user_id,
        full_name: u.full_name as string | null,
        role: "partner" as const,
        detail: null,
        status: ((u as { status?: string | null }).status ?? "pending") as string,
        created_at: u.created_at as string,
      })),
    ].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    return { users, total: users.length };
  });

// ============ Onglet Parrainage annonceurs ============

export interface AdminReferralRow {
  id: string;
  status: "pending" | "credited";
  created_at: string;
  credited_at: string | null;
  referrer_name: string;
  referrer_code: string;
  referee_name: string;
  referee_user_id: string | null;
  reward_cents: number;
}

export const adminListReferrals = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth, requireAdminMFA])
  .handler(async ({ context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Accès réservé aux administrateurs");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data, error } = await (supabaseAdmin as any)
      .from("advertiser_referral_rewards")
      .select(
        `
        id, status, created_at, credited_at, reward_cents,
        referrer:referrer_id(full_name, company, referral_code, user_id),
        referee:referee_id(full_name, company, user_id)
      `,
      )
      .order("created_at", { ascending: false })
      .limit(500);

    if (error) throw new Error(error.message);

    const rows: AdminReferralRow[] = (data ?? []).map((r: any) => ({
      id: r.id as string,
      status: r.status as "pending" | "credited",
      created_at: r.created_at as string,
      credited_at: r.credited_at as string | null,
      referrer_name: (r.referrer?.company || r.referrer?.full_name || "—") as string,
      referrer_code: (r.referrer?.referral_code || "—") as string,
      referee_name: (r.referee?.company || r.referee?.full_name || "—") as string,
      referee_user_id: (r.referee?.user_id || null) as string | null,
      reward_cents: (r.reward_cents ?? 0) as number,
    }));

    const pending = rows.filter((r) => r.status === "pending").length;
    const credited = rows.filter((r) => r.status === "credited").length;

    return { rows, pending, credited, total: rows.length };
  });

export const adminCreditReferral = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth, requireAdminMFA])
  .validator((d: unknown) => z.object({ refereeUserId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Accès réservé aux administrateurs");

    // Guard: an admin cannot trigger a referral credit for themselves
    if (data.refereeUserId === context.userId) {
      throw new Error("Interdit : vous ne pouvez pas vous créditer vous-même via le parrainage");
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Guard: verify the calling admin is NOT the referrer for this referee
    const { data: rewardRow } = await (supabaseAdmin as any)
      .from("advertiser_referral_rewards")
      .select("referrer_id, referrer:referrer_id(user_id)")
      .eq(
        "referee_id",
        (
          await (supabaseAdmin as any)
            .from("advertiser_profiles")
            .select("id")
            .eq("user_id", data.refereeUserId)
            .maybeSingle()
        ).data?.id,
      )
      .eq("status", "pending")
      .maybeSingle();

    if (rewardRow?.referrer?.user_id === context.userId) {
      throw new Error(
        "Interdit : vous ne pouvez pas déclencher le crédit d'un parrainage dont vous êtes le parrain",
      );
    }

    const { error } = await (supabaseAdmin as any).rpc("credit_advertiser_referral", {
      p_referee_user_id: data.refereeUserId,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// ============ Compteurs pending (KPI bar + badges) ============
export const adminPendingCounts = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth, requireAdminMFA])
  .handler(async ({ context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Accès réservé aux administrateurs");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const [vehiclesRes, briefsRes, posesRes, deposesRes, poseursRes, stripeRes, prestatairesRes] =
      await Promise.all([
        supabaseAdmin
          .from("vehicles")
          .select("id", { count: "exact", head: true })
          .eq("status", "pending"),
        supabaseAdmin
          .from("advertiser_briefs")
          .select("id", { count: "exact", head: true })
          .eq("status", "pending" as never),
        supabaseAdmin
          .from("campaign_requests")
          .select("id", { count: "exact", head: true })
          .eq("installation_status", "pending_approval"),
        supabaseAdmin
          .from("campaign_requests")
          .select("id", { count: "exact", head: true })
          .eq("depose_status", "pending_approval"),
        supabaseAdmin
          .from("payee_profiles")
          .select("id", { count: "exact", head: true })
          .eq("certification_status", "pending"),
        supabaseAdmin
          .from("payee_profiles")
          .select("stripe_account_id, stripe_charges_enabled")
          .eq("kind", "installer"),
        supabaseAdmin
          .from("provider_profiles")
          .select("user_id", { count: "exact", head: true })
          .eq("status", "pending"),
      ]);

    const stripeIncomplete = (stripeRes.data ?? []).filter(
      (p: { stripe_account_id: string | null; stripe_charges_enabled: boolean | null }) =>
        p.stripe_account_id && !p.stripe_charges_enabled,
    ).length;
    const stripeNeverStarted = (stripeRes.data ?? []).filter(
      (p: { stripe_account_id: string | null }) => !p.stripe_account_id,
    ).length;

    return {
      vehicles: vehiclesRes.count ?? 0,
      briefs: briefsRes.count ?? 0,
      poses: posesRes.count ?? 0,
      deposes: deposesRes.count ?? 0,
      poseurs: poseursRes.count ?? 0,
      stripe: stripeIncomplete + stripeNeverStarted,
      prestataires: prestatairesRes.count ?? 0,
    };
  });

// ── Stats GMV par région ──────────────────────────────────────────────────────

export type AdminRegionStat = {
  region: string;
  advertiser_count: number;
  campaign_count: number;
  gmv_cents: number;
};

export const getAdminRegionStats = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth, requireAdminMFA])
  .validator((input: unknown) => z.object({}).parse(input ?? {}))
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data: isAdmin } = await supabase.rpc("has_role", {
      _user_id: userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Admin requis");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const [{ data: advertisers }, { data: campaigns }] = await Promise.all([
      (supabaseAdmin as any).from("advertiser_profiles").select("target_region"),
      (supabaseAdmin as any).from("campaign_requests").select("target_region, total_price"),
    ]);

    const REGIONS = ["europe", "moyen_orient", "afrique", "asie", "amerique"];
    const stats: AdminRegionStat[] = REGIONS.map((region) => {
      const ads = (advertisers ?? []).filter(
        (a: { target_region: string | null }) => a.target_region === region,
      );
      const camps = (campaigns ?? []).filter(
        (c: { target_region: string | null }) => c.target_region === region,
      );
      const gmv_cents = camps.reduce(
        (s: number, c: { total_price: number | null }) =>
          s + Math.round((c.total_price ?? 0) * 100),
        0,
      );
      return { region, advertiser_count: ads.length, campaign_count: camps.length, gmv_cents };
    });

    return { ok: true as const, stats };
  });

// ============ Upload subsidiaire (CGU art. 15) ============

/** Campagnes approuvées sans photos de pose : candidats à l'upload subsidiaire admin. */
export const adminListCampaignsMissingInstallation = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth, requireAdminMFA])
  .handler(async ({ context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Accès réservé aux administrateurs");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data } = await supabaseAdmin
      .from("campaign_requests")
      .select("id, spot_name, company, start_date, end_date, installation_status")
      .eq("status", "approved")
      .is("installation_photos", null)
      .not("installation_status", "in", '("approved","impossible")')
      .order("start_date", { ascending: true })
      .limit(100);
    return { campaigns: data ?? [] };
  });

/** Soumet les 4 photos de pose pour le compte de l'administrateur (prestataire subsidiaire CGU art. 15). */
export const adminSubmitSubsidiaryInstallationPhotos = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth, requireAdminMFA])
  .validator((d: unknown) =>
    z
      .object({
        campaignRequestId: z.string().uuid(),
        photos: z.object({
          front: z.string().min(1),
          left: z.string().min(1),
          right: z.string().min(1),
          rear: z.string().min(1),
        }),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Accès réservé aux administrateurs");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("campaign_requests")
      .update({
        installation_photos: {
          claimed_by: context.userId,
          claimed_at: new Date().toISOString(),
          ...data.photos,
          submitted_at: new Date().toISOString(),
          admin_subsidiary_upload: true,
        },
        installation_status: "pending_approval",
        installation_notes:
          "📋 Photos soumises par l'administrateur MoveSpot en tant que prestataire de substitution (CGU art. 15) — en attente de validation.",
        installation_reviewed_at: null,
        pose_installer_user_id: context.userId,
      })
      .eq("id", data.campaignRequestId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// ============ Vérification assurances (verrou opérationnel) ============
export const adminGetInsuranceCompliance = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth, requireAdminMFA])
  .handler(async ({ context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Accès réservé aux administrateurs");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [
      { count: verifiedDrivers },
      { count: totalDrivers },
      { count: verifiedInstallers },
      { count: totalInstallers },
    ] = await Promise.all([
      supabaseAdmin
        .from("vehicles")
        .select("id", { count: "exact", head: true })
        .eq("auto_insurance_verified", true)
        .eq("status", "approved"),
      supabaseAdmin
        .from("vehicles")
        .select("id", { count: "exact", head: true })
        .eq("status", "approved"),
      supabaseAdmin
        .from("payee_profiles")
        .select("id", { count: "exact", head: true })
        .eq("rcpro_verified", true)
        .eq("certification_status", "certified"),
      supabaseAdmin
        .from("payee_profiles")
        .select("id", { count: "exact", head: true })
        .eq("certification_status", "certified"),
    ]);
    return {
      hasVerifiedDriver: (verifiedDrivers ?? 0) > 0,
      hasVerifiedInstaller: (verifiedInstallers ?? 0) > 0,
      verifiedDrivers: verifiedDrivers ?? 0,
      totalDrivers: totalDrivers ?? 0,
      verifiedInstallers: verifiedInstallers ?? 0,
      totalInstallers: totalInstallers ?? 0,
    };
  });

export const adminVerifyVehicleInsurance = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth, requireAdminMFA])
  .validator((d: unknown) =>
    z
      .object({
        vehicleId: z.string().uuid(),
        expiresAt: z.string().nullable().optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Accès réservé aux administrateurs");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("vehicles")
      .update({
        auto_insurance_verified: true,
        auto_insurance_verified_at: new Date().toISOString(),
        auto_insurance_verified_by: context.userId,
        ...(data.expiresAt ? { auto_insurance_expires_at: data.expiresAt } : {}),
      })
      .eq("id", data.vehicleId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminVerifyInstallerRCPro = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth, requireAdminMFA])
  .validator((d: unknown) =>
    z
      .object({
        payeeProfileId: z.string().uuid(),
        expiresAt: z.string().nullable().optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Accès réservé aux administrateurs");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("payee_profiles")
      .update({
        rcpro_verified: true,
        rcpro_verified_at: new Date().toISOString(),
        rcpro_verified_by: context.userId,
        ...(data.expiresAt ? { rcpro_expires_at: data.expiresAt } : {}),
      })
      .eq("id", data.payeeProfileId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// ============ Copilote Admin ============

export type CopiloteUrgences = {
  moderationAlerts: Array<{
    id: string;
    severity: number;
    intent: string;
    flags: string[];
    suggested_action: string | null;
    created_at: string;
  }>;
  refundReviews: Array<{
    id: string;
    refund_request_id: string;
    decision: string;
    risk_score: string;
    suggested_admin_note: string;
    analyzed_at: string;
  }>;
  vehiclesNoInsurance: Array<{
    id: string;
    name: string;
    type: string;
    owner_id: string;
    created_at: string;
  }>;
  poseurNoRCPro: Array<{
    id: string;
    full_name: string;
    user_id: string;
    created_at: string;
  }>;
};

export type CopiloteOpportunite = {
  orphanBriefs: Array<{
    id: string;
    title: string;
    description: string;
    budget_max: number | null;
    created_at: string;
    advertiser_id: string;
    proposal_count: number;
  }>;
  inactiveAdvertisers: Array<{
    id: string;
    full_name: string;
    company: string | null;
    user_id: string;
    updated_at: string;
  }>;
};

export const adminCopiloteUrgences = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth, requireAdminMFA])
  .handler(async ({ context }) => {
    const { data: isAdminRole } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdminRole) throw new Error("Accès réservé aux administrateurs");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const [
      { data: moderationAlerts },
      { data: refundReviews },
      { data: vehiclesNoInsurance },
      { data: poseurNoRCPro },
    ] = await Promise.all([
      supabaseAdmin
        .from("moderation_alerts")
        .select("id, severity, intent, flags, suggested_action, created_at")
        .eq("reviewed", false)
        .gte("severity", 0.8)
        .order("created_at", { ascending: false })
        .limit(20),
      supabaseAdmin
        .from("refund_claims_moderation")
        .select("id, refund_request_id, decision, risk_score, suggested_admin_note, analyzed_at")
        .eq("decision", "requires_human_review")
        .order("analyzed_at", { ascending: false })
        .limit(20),
      supabaseAdmin
        .from("vehicles")
        .select("id, name, type, owner_id, created_at")
        .eq("status", "approved")
        .eq("auto_insurance_verified", false)
        .order("created_at", { ascending: true })
        .limit(20),
      supabaseAdmin
        .from("payee_profiles")
        .select("id, full_name, user_id, created_at")
        .eq("certification_status", "certified")
        .eq("rcpro_verified", false)
        .order("created_at", { ascending: true })
        .limit(20),
    ]);

    return {
      moderationAlerts: moderationAlerts ?? [],
      refundReviews: refundReviews ?? [],
      vehiclesNoInsurance: vehiclesNoInsurance ?? [],
      poseurNoRCPro: poseurNoRCPro ?? [],
    } as CopiloteUrgences;
  });

export const adminCopiloteOpportunites = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth, requireAdminMFA])
  .handler(async ({ context }) => {
    const { data: isAdminRole } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdminRole) throw new Error("Accès réservé aux administrateurs");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const fortyEightHoursAgo = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString();
    const twentyOneDaysAgo = new Date(Date.now() - 21 * 24 * 60 * 60 * 1000).toISOString();

    const { data: oldOpenBriefs } = await supabaseAdmin
      .from("advertiser_briefs")
      .select("id, title, description, budget_max, created_at, advertiser_id")
      .eq("status", "open")
      .lt("created_at", fortyEightHoursAgo)
      .order("created_at", { ascending: true })
      .limit(30);

    let orphanBriefs: CopiloteOpportunite["orphanBriefs"] = [];
    if (oldOpenBriefs && oldOpenBriefs.length > 0) {
      const briefIds = oldOpenBriefs.map((b) => b.id);
      const { data: proposals } = await supabaseAdmin
        .from("brief_proposals")
        .select("brief_id")
        .in("brief_id", briefIds);

      const proposalCounts = new Map<string, number>();
      (proposals ?? []).forEach((p) => {
        proposalCounts.set(p.brief_id, (proposalCounts.get(p.brief_id) ?? 0) + 1);
      });

      orphanBriefs = oldOpenBriefs
        .map((b) => ({ ...b, proposal_count: proposalCounts.get(b.id) ?? 0 }))
        .filter((b) => b.proposal_count === 0)
        .slice(0, 15);
    }

    const { data: inactiveAdvertisers } = await supabaseAdmin
      .from("advertiser_profiles")
      .select("id, full_name, company, user_id, updated_at")
      .lt("updated_at", twentyOneDaysAgo)
      .order("updated_at", { ascending: true })
      .limit(15);

    return {
      orphanBriefs,
      inactiveAdvertisers: inactiveAdvertisers ?? [],
    } as CopiloteOpportunite;
  });

export const adminMarkModerationReviewed = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth, requireAdminMFA])
  .validator((d: unknown) => z.object({ alertId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: isAdminRole } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdminRole) throw new Error("Accès réservé aux administrateurs");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("moderation_alerts")
      .update({
        reviewed: true,
        reviewed_at: new Date().toISOString(),
        reviewed_by: context.userId,
      })
      .eq("id", data.alertId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminSendBriefRelance = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth, requireAdminMFA])
  .validator((d: unknown) =>
    z
      .object({
        briefId: z.string().uuid(),
        advertiserId: z.string().uuid(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { data: isAdminRole } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdminRole) throw new Error("Accès réservé aux administrateurs");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const [{ data: brief }, { data: profile }] = await Promise.all([
      supabaseAdmin.from("advertiser_briefs").select("title").eq("id", data.briefId).single(),
      supabaseAdmin
        .from("advertiser_profiles")
        .select("user_id, full_name")
        .eq("id", data.advertiserId)
        .single(),
    ]);

    if (!brief || !profile) throw new Error("Brief ou profil introuvable");

    await supabaseAdmin.functions.invoke("send-push", {
      body: {
        userId: profile.user_id,
        title: "Votre brief attend des propositions",
        body: `Votre brief "${brief.title}" est disponible. Des prestataires peuvent vous contacter.`,
      },
    });

    await supabaseAdmin.from("admin_cron_logs").insert({
      job_name: "copilote-brief-relance",
      status: "success",
      result: { briefId: data.briefId, advertiserId: data.advertiserId, sentBy: context.userId },
    });

    return { ok: true };
  });

// ============ Onglet Prestataires ============
export const adminSetProviderStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth, requireAdminMFA])
  .validator((d: unknown) =>
    z
      .object({
        userId: z.string().uuid(),
        status: z.enum(["pending", "approved", "rejected", "suspended"]),
        adminNotes: z.string().max(500).nullable(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { data: isAdminRole } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdminRole) throw new Error("Accès réservé aux administrateurs");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("provider_profiles")
      .update({ status: data.status, admin_notes: data.adminNotes })
      .eq("user_id", data.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminListProviders = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth, requireAdminMFA])
  .handler(async ({ context }) => {
    const { data: isAdminRole } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdminRole) throw new Error("Accès réservé aux administrateurs");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data } = await supabaseAdmin
      .from("provider_profiles")
      .select(
        "user_id, company, siret, full_name, email, phone, website, description, coverage_areas, portfolio_urls, pricing_info, status, admin_notes, services, created_at, kbis_url, rc_pro_url, rc_pro_expiry, rib_url, id_doc_url, docs_ai_status, docs_ai_report",
      )
      .order("created_at", { ascending: false });
    return data ?? [];
  });

// ── Beta Whitelist ───────────────────────────────────────────────────────────

export const addBetaWhitelistEntry = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth, requireAdminMFA])
  .validator((input: { email: string; note?: string }) =>
    z
      .object({
        email: z.string().email().max(254),
        note: z.string().max(200).optional(),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("beta_whitelist" as never)
      .insert({ email: data.email.toLowerCase(), note: data.note ?? null } as never);
    if (error) {
      const pgError = error as { code?: string; message: string };
      throw new Error(pgError.code === "23505" ? "Email déjà dans la liste" : pgError.message);
    }
    return { ok: true };
  });

export const removeBetaWhitelistEntry = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth, requireAdminMFA])
  .validator((input: { id: string }) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("beta_whitelist" as never)
      .delete()
      .eq("id" as never, data.id);
    if (error) throw new Error((error as { message: string }).message);
    return { ok: true };
  });

// ─── Signup Log ──────────────────────────────────────────────────────────────

export type AdminSignupLogRow = {
  id: string;
  user_id: string | null;
  email: string | null;
  created_at: string;
  flagged: boolean;
  flag_reason: string | null;
  reviewed: boolean;
  reviewed_at: string | null;
};

export const adminListSignupLog = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth, requireAdminMFA])
  .handler(async () => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await (supabaseAdmin as any)
      .from("admin_signup_log")
      .select("id, user_id, email, created_at, flagged, flag_reason, reviewed, reviewed_at")
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) throw new Error((error as { message: string }).message);
    return { rows: (data ?? []) as AdminSignupLogRow[] };
  });

export const adminMarkSignupReviewed = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth, requireAdminMFA])
  .validator((d: unknown) => z.object({ id: z.string().uuid(), reviewed: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await (supabaseAdmin as any)
      .from("admin_signup_log")
      .update({
        reviewed: data.reviewed,
        reviewed_by: context.userId,
        reviewed_at: data.reviewed ? new Date().toISOString() : null,
      })
      .eq("id", data.id);
    if (error) throw new Error((error as { message: string }).message);
    return { ok: true };
  });
