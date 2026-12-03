-- Protège les données client (service_quotes) contre l'accès par des prestataires
-- sans abonnement actif.
--
-- Avant ce patch, la policy "Provider reads own quotes" permettait à tout prestataire
-- authentifié de lire les devis (messages client, budget, brief) sans vérification
-- d'abonnement Stripe. Un prestataire non-abonné pouvait donc accéder aux données
-- confidentielles des annonceurs.
--
-- Après : la lecture et la mise à jour des devis sont conditionnées à un statut
-- d'abonnement Stripe 'active' ou 'trialing' (essai gratuit 14 j).

-- ── SELECT ────────────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Provider reads own quotes" ON public.service_quotes;

CREATE POLICY "Provider reads own quotes"
  ON public.service_quotes FOR SELECT TO authenticated
  USING (
    auth.uid() = provider_id
    AND EXISTS (
      SELECT 1 FROM public.provider_profiles pp
      WHERE pp.user_id = auth.uid()
        AND pp.stripe_subscription_status IN ('active', 'trialing')
    )
  );

-- ── UPDATE ────────────────────────────────────────────────────────────────────
-- Un prestataire sans abonnement ne doit pas non plus pouvoir répondre à un devis.
DROP POLICY IF EXISTS "Provider updates own quote" ON public.service_quotes;

CREATE POLICY "Provider updates own quote"
  ON public.service_quotes FOR UPDATE TO authenticated
  USING (
    auth.uid() = provider_id
    AND EXISTS (
      SELECT 1 FROM public.provider_profiles pp
      WHERE pp.user_id = auth.uid()
        AND pp.stripe_subscription_status IN ('active', 'trialing')
    )
  )
  WITH CHECK (
    auth.uid() = provider_id
    AND EXISTS (
      SELECT 1 FROM public.provider_profiles pp
      WHERE pp.user_id = auth.uid()
        AND pp.stripe_subscription_status IN ('active', 'trialing')
    )
  );
