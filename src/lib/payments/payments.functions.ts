import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { captureServerException, withSentryCapture } from "@/lib/sentry.server";
import { safeReturnUrl } from "@/lib/security/safe-return-url";
import { PROVIDER_PLANS, PROVIDER_TRIAL_DAYS } from "@/lib/providers/provider-plans";

// Essai gratuit des abonnements campagne : fixé côté serveur, jamais lu depuis la requête.
const CAMPAIGN_TRIAL_DAYS = 14;
const CAMPAIGN_PRICE_IDS = ["campaign_vehicle_monthly"] as const;
const PROVIDER_PRICE_IDS = PROVIDER_PLANS.map((p) => p.id) as [string, ...string[]];

// ================== ADVERTISER — Wallet top-up via Stripe Checkout ==================
// Montants autorisés : liste fermée pour éviter qu'un annonceur ne définisse un montant
// arbitraire (ex. 1 centime ou 10 000 €). Toute valeur hors liste est rejetée côté serveur.
const TOPUP_ALLOWED_EUROS = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000] as const;
type TopupAmountEuros = (typeof TOPUP_ALLOWED_EUROS)[number];

const TopupInput = z.object({
  amountEuros: z
    .number()
    .refine((v): v is TopupAmountEuros => (TOPUP_ALLOWED_EUROS as readonly number[]).includes(v), {
      message: "Montant de recharge non autorisé. Utilisez l'un des montants prédéfinis.",
    }),
  returnUrl: z
    .string()
    .url()
    .transform((u) => safeReturnUrl(u, "/advertiser/portefeuille")),
  environment: z.enum(["sandbox", "live"]).optional(),
  campaignBriefId: z.string().uuid().nullable().optional(),
  billingCountry: z.string().min(2).max(2).optional(),
  billingPostalCode: z.string().max(12).optional(),
});

type CheckoutSessionResult = { url: string; id: string } | { error: string };

export const createWalletTopupCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: z.infer<typeof TopupInput>) => TopupInput.parse(d))
  .handler(async ({ data, context }): Promise<CheckoutSessionResult> => {
    const { userId, supabase } = context;
    const { createStripeClient, getStripeErrorMessage } = await import("./stripe.server");

    // Restreindre le rechargement portefeuille aux annonceurs enregistrés.
    // Un propriétaire, chauffeur, partenaire ou prestataire n'a pas de portefeuille annonceur.
    const { data: advProfile } = await supabase
      .from("advertiser_profiles")
      .select("user_id")
      .eq("user_id", userId)
      .maybeSingle();
    if (!advProfile) {
      return { error: "Le rechargement du portefeuille est réservé aux annonceurs enregistrés." };
    }

    // --- Rate limiting (utilise les transactions réussies comme base de comptage) ---
    const oneHourAgo = new Date(Date.now() - 3_600_000).toISOString();
    const oneDayAgo = new Date(Date.now() - 86_400_000).toISOString();
    const { data: recentTxs } = await supabase
      .from("wallet_transactions")
      .select("amount_cents, created_at")
      .eq("user_id", userId)
      .eq("kind", "topup")
      .gte("created_at", oneDayAgo);

    type TxRow = { amount_cents: number | null; created_at: string };
    const txs: TxRow[] = recentTxs ?? [];
    const lastHourCount = txs.filter((t) => t.created_at >= oneHourAgo).length;
    if (lastHourCount >= 5) {
      return { error: "Trop de recharges en peu de temps. Réessayez dans une heure." };
    }
    const dailyTotalCents = txs.reduce((s, t) => s + (t.amount_cents ?? 0), 0);
    const requestedCents = Math.round(data.amountEuros * 100);
    if (dailyTotalCents + requestedCents > 100_000) {
      return {
        error:
          "Limite de recharge journalière atteinte (1 000 €). Contactez le support si nécessaire.",
      };
    }

    try {
      const stripe = createStripeClient();
      const amountCents = requestedCents;
      const { data: userRow } = await supabase.auth.getUser();
      const email = userRow.user?.email ?? undefined;

      const resolveOrCreateCustomer = async (options: { email?: string; userId: string }) => {
        if (!/^[a-zA-Z0-9_-]+$/.test(options.userId)) throw new Error("Utilisateur invalide");

        const found = await stripe.customers.search({
          query: `metadata['userId']:'${options.userId}'`,
          limit: 1,
        });
        if (found.data.length) return found.data[0].id;

        if (options.email) {
          const existing = await stripe.customers.list({ email: options.email, limit: 1 });
          if (existing.data.length) {
            const customer = existing.data[0];
            if (customer.metadata?.userId !== options.userId) {
              await stripe.customers.update(customer.id, {
                metadata: { ...customer.metadata, userId: options.userId },
              });
            }
            return customer.id;
          }
        }

        const created = await stripe.customers.create({
          ...(options.email && { email: options.email }),
          metadata: { userId: options.userId },
        });
        return created.id;
      };

      const customerId = await resolveOrCreateCustomer({ email, userId });

      // Traitement fiscal selon la localisation de l'annonceur (DOM 8,5 % vs art. 259 B CGI)
      const { determineTaxBehavior } = await import("./tax");
      const tax = determineTaxBehavior(data.billingCountry ?? "", data.billingPostalCode ?? "");
      if (data.billingCountry) {
        try {
          await stripe.customers.update(customerId, { tax_exempt: tax.exempt } as never);
        } catch {
          // non bloquant
        }
      }

      const successUrl = `${data.returnUrl}${data.returnUrl.includes("?") ? "&" : "?"}topup=success&session_id={CHECKOUT_SESSION_ID}`;

      const sessionParams = {
        mode: "payment",
        ui_mode: "hosted_page",
        success_url: successUrl,
        cancel_url: data.returnUrl,
        customer: customerId,
        line_items: [
          {
            price_data: {
              // Facturation en euros (règles fiscales MoveSpot Guadeloupe / art. 259 B CGI).
              currency: "eur",
              product_data: {
                name: "Recharge portefeuille MoveSpot",
                description: "Crédit publicitaire pour campagnes ponctuelles",
              },
              unit_amount: amountCents,
              tax_behavior: tax.tax_behavior,
            },
            quantity: 1,
          },
        ],

        metadata: {
          kind: "wallet_topup",
          user_id: userId,
          userId,
          amount_cents: String(amountCents),
          tax_treatment: tax.description,
          tax_mention: tax.invoiceMention,
          tax_rate: String(tax.rate),
          ...(data.campaignBriefId ? { campaign_brief_id: data.campaignBriefId } : {}),
        },
        payment_intent_data: {
          description: `Recharge portefeuille MoveSpot${tax.description ? ` — ${tax.description}` : ""}`,

          metadata: {
            kind: "wallet_topup",
            user_id: userId,
            userId,
            amount_cents: String(amountCents),
            ...(data.campaignBriefId ? { campaign_brief_id: data.campaignBriefId } : {}),
          },
        },
      } as Record<string, unknown>;

      const session = await stripe.checkout.sessions.create({
        ...sessionParams,
        payment_method_types: ["card"],
        // Collecte l'adresse de facturation → alimente la vérification AVS de Stripe Radar.
        billing_address_collection: "required",
        // Collecte le numéro de téléphone → signal d'identité supplémentaire pour Radar.
        phone_number_collection: { enabled: true },
        // Demande systématiquement la 3D Secure quand la carte la supporte.
        payment_method_options: { card: { request_three_d_secure: "any" } },
      } as never);

      return { url: session.url ?? "", id: session.id };
    } catch (error) {
      captureServerException(error, { category: "payment", userId });
      return { error: getStripeErrorMessage(error) };
    }
  });

// ================== OWNER — Stripe Connect Express onboarding ==================
const OnboardingInput = z.object({
  returnUrl: z
    .string()
    .url()
    .transform((u) => safeReturnUrl(u, "/owner")),
});

export const createConnectOnboardingLink = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: z.infer<typeof OnboardingInput>) => OnboardingInput.parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { createStripeClient, getDefaultStripeEnvironment } = await import("./stripe.server");
    const stripe = createStripeClient(getDefaultStripeEnvironment());

    const { data: profile, error } = await supabase
      .from("owner_profiles")
      .select("id, stripe_account_id, full_name")
      .eq("user_id", userId)
      .maybeSingle();
    if (error || !profile) throw new Error("Profil propriétaire introuvable");

    let accountId = profile.stripe_account_id;
    if (!accountId) {
      const { data: userRow } = await supabase.auth.getUser();
      const email = userRow.user?.email ?? undefined;
      const account = await stripe.accounts.create({
        type: "express",
        country: "FR",
        email,
        capabilities: {
          transfers: { requested: true },
        },
        business_type: "individual",
        metadata: { user_id: userId, owner_profile_id: profile.id },
      });
      accountId = account.id;
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { error: saveErr } = await supabaseAdmin
        .from("owner_profiles")
        .update({ stripe_account_id: accountId, stripe_connect_account_id: accountId } as never)
        .eq("id", profile.id);
      if (saveErr) console.error("[createConnectOnboardingLink] stripe_account_id save failed:", saveErr);
    }

    const link = await stripe.accountLinks.create({
      account: accountId,
      refresh_url: data.returnUrl,
      return_url: data.returnUrl,
      type: "account_onboarding",
    });

    return { url: link.url };
  });

export const getConnectAccountStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data: profile } = await supabase
      .from("owner_profiles")
      .select(
        "stripe_account_id, stripe_charges_enabled, stripe_payouts_enabled, stripe_details_submitted",
      )
      .eq("user_id", userId)
      .maybeSingle();

    if (!profile?.stripe_account_id) {
      return {
        connected: false,
        charges_enabled: false,
        payouts_enabled: false,
        details_submitted: false,
      };
    }

    // Refresh live status from Stripe
    const { createStripeClient, getDefaultStripeEnvironment } = await import("./stripe.server");
    const stripe = createStripeClient(getDefaultStripeEnvironment());
    try {
      const acc = await stripe.accounts.retrieve(profile.stripe_account_id);
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      await supabaseAdmin
        .from("owner_profiles")
        .update({
          stripe_charges_enabled: acc.charges_enabled,
          stripe_payouts_enabled: acc.payouts_enabled,
          stripe_details_submitted: acc.details_submitted,
          stripe_onboarding_completed_at: acc.details_submitted ? new Date().toISOString() : null,
        } as never)
        .eq("user_id", userId);
      return {
        connected: true,
        charges_enabled: acc.charges_enabled,
        payouts_enabled: acc.payouts_enabled,
        details_submitted: acc.details_submitted,
      };
    } catch {
      return {
        connected: true,
        charges_enabled: profile.stripe_charges_enabled,
        payouts_enabled: profile.stripe_payouts_enabled,
        details_submitted: profile.stripe_details_submitted,
      };
    }
  });

// ================== ADMIN — Transfer 70% to owner Connect account ==================
const TransferInput = z.object({ campaignRequestId: z.string().uuid() });

export const transferToOwner = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: z.infer<typeof TransferInput>) => TransferInput.parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: isAdmin } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
    if (!isAdmin) throw new Error("Admin requis");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: campaign, error } = await supabaseAdmin
      .from("campaign_requests")
      .select(
        "id, vehicle_id, owner_amount_cents, payment_status, payout_status, stripe_transfer_id, spot_name",
      )
      .eq("id", data.campaignRequestId)
      .single();
    if (error || !campaign) throw new Error("Campagne introuvable");
    if (campaign.payment_status !== "paid") throw new Error("Campagne non payée");
    if (campaign.payout_status === "transferred" || campaign.stripe_transfer_id) {
      return { ok: true, alreadyDone: true };
    }
    if (!campaign.owner_amount_cents || campaign.owner_amount_cents <= 0)
      throw new Error("Montant à reverser invalide");
    if (!campaign.vehicle_id) throw new Error("Véhicule introuvable");

    const { data: vehicle } = await supabaseAdmin
      .from("vehicles")
      .select("owner_id")
      .eq("id", campaign.vehicle_id)
      .single();
    if (!vehicle?.owner_id) throw new Error("Propriétaire introuvable");

    const { data: ownerRaw } = await (
      supabaseAdmin as unknown as {
        from: (t: string) => {
          select: (c: string) => {
            eq: (
              col: string,
              val: string,
            ) => {
              single: () => Promise<{
                data: {
                  stripe_account_id: string | null;
                  stripe_payouts_enabled: boolean;
                  vigilance_statut: string | null;
                } | null;
              }>;
            };
          };
        };
      }
    )
      .from("owner_profiles")
      .select("stripe_account_id, stripe_payouts_enabled, vigilance_statut")
      .eq("id", vehicle.owner_id)
      .single();
    const owner = ownerRaw;
    if (!owner?.stripe_account_id)
      throw new Error("Le propriétaire n'a pas connecté son compte Stripe");
    if (!owner.stripe_payouts_enabled)
      throw new Error("Le compte Stripe du propriétaire n'est pas encore actif");

    // ── Contrôle de vigilance Urssaf (Art. L.8222-1 Code du travail) ──────────
    // Si le propriétaire a dépassé 5 000 € de gains et que son attestation
    // Urssaf n'est pas encore validée, on bloque le virement.
    if (owner.vigilance_statut === "BLOQUE") {
      throw new Error(
        "Virement suspendu : l'attestation de vigilance Urssaf du propriétaire est en attente de validation. " +
          "Le propriétaire doit se connecter à son espace pour soumettre son attestation.",
      );
    }

    const { createStripeClient, getDefaultStripeEnvironment } = await import("./stripe.server");
    const stripe = createStripeClient(getDefaultStripeEnvironment());
    const transfer = await stripe.transfers.create({
      amount: campaign.owner_amount_cents,
      currency: "eur",
      destination: owner.stripe_account_id,
      description: `Reversement campagne — ${campaign.spot_name}`,
      metadata: { campaign_request_id: campaign.id },
    });

    await supabaseAdmin
      .from("campaign_requests")
      .update({
        stripe_transfer_id: transfer.id,
        payout_status: "transferred",
        owner_transferred_at: new Date().toISOString(),
      } as never)
      .eq("id", campaign.id);

    return { ok: true, transferId: transfer.id };
  });

// ================== ADVERTISER — Campaign subscription (essai 14 j, N véhicules) ==================
// Équivalent applicatif du payload Make/Stripe : mode subscription, quantité = nb de véhicules,
// essai gratuit de 14 jours, metadata campagne. Checkout intégré (pas de redirection).
const SubscriptionInput = z.object({
  priceId: z.enum(CAMPAIGN_PRICE_IDS),
  vehicleQuantity: z.number().int().min(1).max(500),
  campaignRequestId: z.string().uuid().nullable().optional(),
  returnUrl: z
    .string()
    .url()
    .transform((u) => safeReturnUrl(u, "/advertiser")),
  environment: z.enum(["sandbox", "live"]).optional(),
  billingCountry: z.string().min(2).max(2).optional(),
  billingPostalCode: z.string().max(12).optional(),
});

export const createCampaignSubscriptionCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: z.input<typeof SubscriptionInput>) => SubscriptionInput.parse(d))
  .handler(async ({ data, context }): Promise<CheckoutSessionResult> => {
    const { userId, supabase } = context;
    const { createStripeClient, getStripeErrorMessage } = await import("./stripe.server");

    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

      // Restreindre aux annonceurs enregistrés uniquement.
      const { data: advProfile } = await supabaseAdmin
        .from("advertiser_profiles")
        .select("user_id")
        .eq("user_id", userId)
        .maybeSingle();
      if (!advProfile) {
        return { error: "Cette fonctionnalité est réservée aux annonceurs enregistrés." };
      }

      // Each campaign subscription covers exactly one vehicle — never trust the
      // client-supplied vehicleQuantity to prevent billing manipulation (Lovable sec #9).
      let vehicleQuantity = 1;
      if (data.campaignRequestId) {
        // Vérification d'appartenance via supabaseAdmin (bypass RLS).
        const { data: ownCampaign } = await supabaseAdmin
          .from("campaign_requests")
          .select("id")
          .eq("id", data.campaignRequestId)
          .eq("user_id", userId)
          .maybeSingle();
        if (!ownCampaign) {
          return { error: "Campagne introuvable ou accès non autorisé." };
        }
        vehicleQuantity = 1;
      }

      const stripe = createStripeClient();
      const { data: userRow } = await supabase.auth.getUser();
      const email = userRow.user?.email ?? undefined;

      // Customer porteur de metadata.userId (recherchable ensuite)
      let customerId: string | undefined;
      const found = await stripe.customers.search({
        query: `metadata['userId']:'${userId}'`,
        limit: 1,
      });
      if (found.data.length) {
        customerId = found.data[0].id;
      } else if (email) {
        const existing = await stripe.customers.list({ email, limit: 1 });
        if (existing.data.length) {
          customerId = existing.data[0].id;
          if (existing.data[0].metadata?.userId !== userId) {
            await stripe.customers.update(customerId, {
              metadata: { ...existing.data[0].metadata, userId },
            });
          }
        }
      }
      if (!customerId) {
        const created = await stripe.customers.create({
          ...(email && { email }),
          metadata: { userId },
        });
        customerId = created.id;
      }

      // priceId lisible → price Stripe via lookup_key
      const prices = await stripe.prices.list({ lookup_keys: [data.priceId] });
      if (!prices.data.length) return { error: "Tarif introuvable" };
      const price = prices.data[0];

      // Traitement fiscal selon la localisation de l'annonceur
      const { determineTaxBehavior } = await import("./tax");
      const tax = determineTaxBehavior(data.billingCountry ?? "", data.billingPostalCode ?? "");
      if (data.billingCountry) {
        try {
          await stripe.customers.update(customerId, { tax_exempt: tax.exempt } as never);
        } catch {
          // non bloquant
        }
      }

      const successUrl = `${data.returnUrl}${data.returnUrl.includes("?") ? "&" : "?"}subscription=success&session_id={CHECKOUT_SESSION_ID}`;
      const meta: Record<string, string> = {
        kind: "campaign_subscription",
        userId,
        user_id: userId,
        vehicle_quantity: String(vehicleQuantity),
        is_free_trial: "true",
        tax_treatment: tax.description,
        tax_mention: tax.invoiceMention,
        tax_rate: String(tax.rate),
        ...(data.campaignRequestId
          ? { campaign_id: data.campaignRequestId, campaign_brief_id: data.campaignRequestId }
          : {}),
      };

      const baseParams = {
        mode: "subscription",
        ui_mode: "hosted_page",
        success_url: successUrl,
        cancel_url: data.returnUrl,
        customer: customerId,
        line_items: [{ price: price.id, quantity: vehicleQuantity }],
        metadata: meta,
        subscription_data: {
          trial_period_days: CAMPAIGN_TRIAL_DAYS,
          metadata: meta,
        },
      } as Record<string, unknown>;

      // Conformité fiscale automatisée (TVA 8,5 % DOM vs exonération art. 259 B)
      // + collecte du numéro de TVA intracommunautaire (autoliquidation UE).
      let session;
      try {
        session = await stripe.checkout.sessions.create({
          ...baseParams,
          automatic_tax: { enabled: true },
          tax_id_collection: { enabled: true },
        } as never);
      } catch (taxError) {
        // Stripe Tax non activé sur le compte : on retombe sur la session simple.
        console.warn("[subscription] automatic_tax indisponible, fallback", taxError);
        session = await stripe.checkout.sessions.create(baseParams as never);
      }

      return { url: session.url ?? "", id: session.id };
    } catch (error) {
      captureServerException(error, { category: "payment", userId });
      return { error: getStripeErrorMessage(error) };
    }
  });

// ================== PRESTATAIRE — Abonnement mensuel (provider_starter / standard / pro) ==================
const ProviderSubscriptionInput = z.object({
  priceId: z.enum(PROVIDER_PRICE_IDS).default("provider_standard"),
  returnUrl: z
    .string()
    .url()
    .transform((u) => safeReturnUrl(u, "/provider")),
});

export const createProviderSubscriptionCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: z.input<typeof ProviderSubscriptionInput>) =>
    ProviderSubscriptionInput.parse(d),
  )
  .handler(async ({ data, context }): Promise<CheckoutSessionResult> => {
    const { userId, supabase } = context;
    const { createStripeClient, getStripeErrorMessage } = await import("./stripe.server");

    try {
      const stripe = createStripeClient();
      const { data: userRow } = await supabase.auth.getUser();
      const email = userRow.user?.email ?? undefined;

      // Cherche ou crée le customer Stripe
      let customerId: string | undefined;
      const found = await stripe.customers.search({
        query: `metadata['userId']:'${userId}'`,
        limit: 1,
      });
      if (found.data.length) {
        customerId = found.data[0].id;
      } else if (email) {
        const existing = await stripe.customers.list({ email, limit: 1 });
        if (existing.data.length) {
          customerId = existing.data[0].id;
          if (existing.data[0].metadata?.userId !== userId) {
            await stripe.customers.update(customerId, {
              metadata: { ...existing.data[0].metadata, userId },
            });
          }
        }
      }
      if (!customerId) {
        const created = await stripe.customers.create({
          ...(email && { email }),
          metadata: { userId },
        });
        customerId = created.id;
      }

      // Sauvegarde le customer ID dans le profil prestataire
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      // L'essai gratuit est accordé une seule fois, à la première souscription.
      const { data: providerRow } = await supabaseAdmin
        .from("provider_profiles")
        .select("stripe_subscription_id")
        .eq("user_id", userId)
        .maybeSingle();
      if (!providerRow) return { error: "Profil prestataire introuvable." };
      const trialDays = providerRow.stripe_subscription_id ? 0 : PROVIDER_TRIAL_DAYS;

      await supabaseAdmin
        .from("provider_profiles")
        .update({ stripe_customer_id: customerId } as never)
        .eq("user_id", userId);

      // Résout le tarif via lookup_key
      const prices = await stripe.prices.list({ lookup_keys: [data.priceId] });
      if (!prices.data.length)
        return { error: `Tarif prestataire introuvable (lookup key : ${data.priceId})` };
      const price = prices.data[0];

      const successUrl = `${data.returnUrl}${data.returnUrl.includes("?") ? "&" : "?"}subscription=success&session_id={CHECKOUT_SESSION_ID}`;
      const meta: Record<string, string> = {
        kind: "provider_subscription",
        userId,
        user_id: userId,
        plan: data.priceId,
      };

      const baseParams = {
        mode: "subscription",
        ui_mode: "hosted_page",
        success_url: successUrl,
        cancel_url: data.returnUrl,
        customer: customerId,
        line_items: [{ price: price.id, quantity: 1 }],
        metadata: meta,
        subscription_data: {
          ...(trialDays > 0 ? { trial_period_days: trialDays } : {}),
          metadata: meta,
        },
      } as Record<string, unknown>;

      let session;
      try {
        session = await stripe.checkout.sessions.create({
          ...baseParams,
          automatic_tax: { enabled: true },
          tax_id_collection: { enabled: true },
        } as never);
      } catch {
        session = await stripe.checkout.sessions.create(baseParams as never);
      }

      return { url: session.url ?? "", id: session.id };
    } catch (error) {
      captureServerException(error, { category: "payment", userId });
      return { error: getStripeErrorMessage(error) };
    }
  });

// ================== PARTENAIRE — Abonnement mensuel (partner_monthly) ==================
const PartnerSubscriptionInput = z.object({
  priceId: z.literal("partner_monthly").default("partner_monthly"),
  returnUrl: z
    .string()
    .url()
    .transform((u) => safeReturnUrl(u, "/partner")),
});

export const createPartnerSubscriptionCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: z.input<typeof PartnerSubscriptionInput>) =>
    PartnerSubscriptionInput.parse(d),
  )
  .handler(async ({ data, context }): Promise<CheckoutSessionResult> => {
    const { userId, supabase } = context;
    const { createStripeClient, getStripeErrorMessage } = await import("./stripe.server");

    try {
      const stripe = createStripeClient();
      const { data: userRow } = await supabase.auth.getUser();
      const email = userRow.user?.email ?? undefined;

      // Cherche ou crée le customer Stripe
      let customerId: string | undefined;
      const found = await stripe.customers.search({
        query: `metadata['userId']:'${userId}'`,
        limit: 1,
      });
      if (found.data.length) {
        customerId = found.data[0].id;
      } else if (email) {
        const existing = await stripe.customers.list({ email, limit: 1 });
        if (existing.data.length) {
          customerId = existing.data[0].id;
          if (existing.data[0].metadata?.userId !== userId) {
            await stripe.customers.update(customerId, {
              metadata: { ...existing.data[0].metadata, userId },
            });
          }
        }
      }
      if (!customerId) {
        const created = await stripe.customers.create({
          ...(email && { email }),
          metadata: { userId },
        });
        customerId = created.id;
      }

      // Sauvegarde le customer ID dans le profil partenaire
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      await supabaseAdmin
        .from("partner_profiles")
        .update({ stripe_customer_id: customerId } as never)
        .eq("user_id", userId);

      // Résout le tarif via lookup_key
      const prices = await stripe.prices.list({ lookup_keys: [data.priceId] });
      if (!prices.data.length)
        return { error: "Tarif partenaire introuvable (lookup key : partner_monthly)" };
      const price = prices.data[0];

      const successUrl = `${data.returnUrl}${data.returnUrl.includes("?") ? "&" : "?"}subscription=success&session_id={CHECKOUT_SESSION_ID}`;
      const meta: Record<string, string> = {
        kind: "partner_subscription",
        userId,
        user_id: userId,
      };

      const baseParams = {
        mode: "subscription",
        ui_mode: "hosted_page",
        success_url: successUrl,
        cancel_url: data.returnUrl,
        customer: customerId,
        line_items: [{ price: price.id, quantity: 1 }],
        metadata: meta,
        subscription_data: { metadata: meta },
      } as Record<string, unknown>;

      let session;
      try {
        session = await stripe.checkout.sessions.create({
          ...baseParams,
          automatic_tax: { enabled: true },
          tax_id_collection: { enabled: true },
        } as never);
      } catch {
        session = await stripe.checkout.sessions.create(baseParams as never);
      }

      return { url: session.url ?? "", id: session.id };
    } catch (error) {
      captureServerException(error, { category: "payment", userId });
      return { error: getStripeErrorMessage(error) };
    }
  });

// Vérifie côté serveur qu'une session de checkout d'abonnement a bien abouti à une
// subscription Stripe active/en essai, et met à jour campaign_requests en conséquence
// (le webhook fait la même chose de façon asynchrone ; cet appel évite d'afficher un
// écran de succès à l'annonceur avant que la subscription existe réellement).
const VerifySubscriptionInput = z.object({ sessionId: z.string().min(5) });

export const verifyCampaignSubscriptionSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: z.infer<typeof VerifySubscriptionInput>) => VerifySubscriptionInput.parse(d))
  .handler(async ({ data, context }) => {
    const { userId } = context;
    const { createStripeClient, getStripeErrorMessage } = await import("./stripe.server");

    try {
      const stripe = createStripeClient();
      const session = await stripe.checkout.sessions.retrieve(data.sessionId, {
        expand: ["subscription"],
      });

      if (session.metadata?.userId !== userId && session.metadata?.user_id !== userId) {
        throw new Response(
          JSON.stringify({ error: "Cette session ne vous appartient pas" }),
          { status: 403, headers: { "Content-Type": "application/json" } },
        );
      }

      const subscription =
        session.subscription && typeof session.subscription !== "string"
          ? session.subscription
          : null;
      const campaignRequestId = session.metadata?.campaign_id ?? null;
      const status = subscription?.status ?? (session.status === "complete" ? "active" : "pending");

      if (subscription) {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const patch = {
          stripe_subscription_id: subscription.id,
          subscription_customer_id:
            typeof subscription.customer === "string"
              ? subscription.customer
              : (subscription.customer?.id ?? null),
          subscription_status: subscription.status,
          subscription_current_period_end: (
            subscription as unknown as { current_period_end?: number }
          ).current_period_end
            ? new Date(
                (subscription as unknown as { current_period_end: number }).current_period_end *
                  1000,
              ).toISOString()
            : null,
        } as never;
        if (campaignRequestId) {
          // La session porte un identifiant choisi à la création : on ne met à jour
          // que la campagne de l'annonceur qui vérifie la session.
          await supabaseAdmin
            .from("campaign_requests")
            .update(patch)
            .eq("id", campaignRequestId)
            .eq("user_id", userId);
        }
      }

      return {
        status,
        campaignRequestId,
        trialEnd: subscription?.trial_end
          ? new Date(subscription.trial_end * 1000).toISOString()
          : null,
      };
    } catch (error) {
      captureServerException(error, { category: "payment", userId });
      return { error: getStripeErrorMessage(error) };
    }
  });

// ================== ADVERTISER — Early-termination penalty via Stripe Checkout ==================
const PenaltyInput = z.object({
  campaignId: z.string().uuid(),
  penaltyCents: z.number().int().positive().max(1_000_000),
  returnUrl: z
    .string()
    .url()
    .transform((u) => safeReturnUrl(u, "/annonceur")),
});

export const createPenaltyCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: z.infer<typeof PenaltyInput>) => PenaltyInput.parse(d))
  .handler(async ({ data, context }): Promise<CheckoutSessionResult> => {
    const { userId, supabase } = context;
    const { createStripeClient, getStripeErrorMessage } = await import("./stripe.server");

    // Verify campaign belongs to current user and penalty is pending
    const { data: campaign, error: fetchErr } = await supabase
      .from("campaign_requests")
      .select("id, early_termination_penalty_cents, penalty_payment_status")
      .eq("id", data.campaignId)
      .eq("user_id", userId)
      .eq("penalty_payment_status", "pending")
      .maybeSingle();

    if (fetchErr || !campaign) {
      return { error: "Campagne introuvable ou pénalité déjà réglée." };
    }

    // Guard: cents from DB takes precedence (never trust client-supplied amount for final charge)
    const chargeCents = campaign.early_termination_penalty_cents ?? data.penaltyCents;
    if (chargeCents <= 0) return { error: "Aucune pénalité à régler." };

    try {
      const stripe = createStripeClient();
      const { data: userRow } = await supabase.auth.getUser();
      const email = userRow.user?.email ?? undefined;

      const resolveOrCreateCustomer = async (opts: { email?: string; userId: string }) => {
        if (!/^[a-zA-Z0-9_-]+$/.test(opts.userId)) throw new Error("Utilisateur invalide");
        const found = await stripe.customers.search({
          query: `metadata['userId']:'${opts.userId}'`,
          limit: 1,
        });
        if (found.data.length) return found.data[0].id;
        const created = await stripe.customers.create({
          ...(opts.email && { email: opts.email }),
          metadata: { userId: opts.userId },
        });
        return created.id;
      };

      const customerId = await resolveOrCreateCustomer({ email, userId });

      const successUrl = `${data.returnUrl}${data.returnUrl.includes("?") ? "&" : "?"}penalty=paid&campaign_id=${data.campaignId}&session_id={CHECKOUT_SESSION_ID}`;

      const session = await stripe.checkout.sessions.create({
        mode: "payment",
        customer: customerId,
        success_url: successUrl,
        cancel_url: data.returnUrl,
        payment_method_types: ["card"],
        billing_address_collection: "required",
        payment_method_options: { card: { request_three_d_secure: "any" } },
        line_items: [
          {
            price_data: {
              currency: "eur",
              product_data: {
                name: "Pénalité de résiliation anticipée MoveSpot",
                description:
                  "Couvre le coût d'installation du vinyle avancé par MoveSpot, non encore amorti.",
              },
              unit_amount: chargeCents,
            },
            quantity: 1,
          },
        ],
        metadata: {
          kind: "early_termination_penalty",
          user_id: userId,
          userId,
          campaign_id: data.campaignId,
          penalty_cents: String(chargeCents),
        },
        payment_intent_data: {
          description: `Pénalité résiliation campagne MoveSpot — ${data.campaignId}`,
          metadata: {
            kind: "early_termination_penalty",
            user_id: userId,
            userId,
            campaign_id: data.campaignId,
            penalty_cents: String(chargeCents),
          },
        },
      } as never);

      // Persist checkout session id on campaign so webhook can correlate
      await supabase
        .from("campaign_requests")
        .update({ penalty_stripe_payment_intent_id: session.payment_intent as string | null })
        .eq("id", data.campaignId);

      return { url: session.url ?? "", id: session.id };
    } catch (error) {
      captureServerException(error, { category: "payment", userId });
      return { error: getStripeErrorMessage(error) };
    }
  });

// ================== ADVERTISER — Server-side cancellation guard ==================
const CancelCampaignInput = z.object({
  campaignId: z.string().uuid(),
  reason: z.string().max(1000).optional(),
});

type CancelCampaignResult =
  | { ok: true; penaltyCents: number; requiresPayment: boolean }
  | { error: string };

export const cancelCampaignServer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: z.infer<typeof CancelCampaignInput>) => CancelCampaignInput.parse(d))
  .handler(async ({ data, context }): Promise<CancelCampaignResult> => {
    const { userId, supabase } = context;

    const { data: campaign, error: fetchErr } = await supabase
      .from("campaign_requests")
      .select(
        "id, start_date, spot_price, installer_total_cost_cents, status, penalty_payment_status",
      )
      .eq("id", data.campaignId)
      .eq("user_id", userId)
      .maybeSingle();

    if (fetchErr || !campaign) return { error: "Campagne introuvable." };

    if (["cancelled", "cancellation_pending", "completed"].includes(campaign.status as string)) {
      return { error: "Cette campagne est déjà résiliée ou terminée." };
    }

    // Guard engagement period server-side
    const {
      computeEarlyTerminationPenaltyCents,
      computeAmortizationDays,
    } = await import("@/lib/payments/setup-fee");

    const dailyRateCents = Math.round(((campaign.spot_price as number | null) ?? 0) * 100);
    const startDate = campaign.start_date ? new Date(campaign.start_date as string) : new Date();
    const daysElapsed = Math.floor((Date.now() - startDate.getTime()) / 86_400_000);
    const costs = {
      installer: campaign.installer_total_cost_cents as number | null,
      creative: (campaign.creative_ownership as string | null) === "movespot"
        ? (campaign.creative_cost_cents as number | null)
        : null,
    };
    const amortDays = computeAmortizationDays(costs, dailyRateCents);

    if (isFinite(amortDays) && daysElapsed < amortDays) {
      return {
        error: `Résiliation bloquée : période d'engagement contractuelle (${daysElapsed}/${amortDays} jours écoulés). Contactez le support si vous avez besoin d'une dérogation.`,
      };
    }

    const penaltyCents = computeEarlyTerminationPenaltyCents(costs, dailyRateCents, daysElapsed);

    const { error: updateErr } = await supabase
      .from("campaign_requests")
      .update({
        status: penaltyCents === 0 ? "cancelled" : "cancellation_pending",
        cancelled_at: new Date().toISOString(),
        cancellation_reason: data.reason ?? null,
        early_termination_penalty_cents: penaltyCents,
        penalty_payment_status: penaltyCents === 0 ? "none" : "pending",
      })
      .eq("id", data.campaignId)
      .eq("user_id", userId);

    if (updateErr) {
      captureServerException(updateErr, { category: "payment", userId });
      return { error: "Erreur lors de la résiliation. Veuillez réessayer." };
    }

    return { ok: true, penaltyCents, requiresPayment: penaltyCents > 0 };
  });
