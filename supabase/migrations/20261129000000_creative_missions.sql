-- ─────────────────────────────────────────────────────────────────────────────
-- creative_missions : missions créatives pour graphistes & vidéastes
-- provider_profiles : ajout showreel_url, stripe_connect_id, stripe_connect_onboarded
-- ─────────────────────────────────────────────────────────────────────────────

-- ── 1. Nouvelles colonnes sur provider_profiles ───────────────────────────────

ALTER TABLE public.provider_profiles
  ADD COLUMN IF NOT EXISTS showreel_url              TEXT,
  ADD COLUMN IF NOT EXISTS stripe_connect_id         TEXT,
  ADD COLUMN IF NOT EXISTS stripe_connect_onboarded  BOOLEAN NOT NULL DEFAULT FALSE;

-- ── 2. Table creative_missions ────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.creative_missions (
  id                   UUID         NOT NULL PRIMARY KEY DEFAULT gen_random_uuid(),
  quote_id             UUID         NOT NULL REFERENCES public.service_quotes(id) ON DELETE RESTRICT,
  advertiser_id        UUID         NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  provider_id          UUID         NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  service_type         TEXT         NOT NULL
                         CHECK (service_type IN ('creation_graphique', 'video_publicitaire')),
  status               TEXT         NOT NULL DEFAULT 'accepted'
                         CHECK (status IN (
                           'accepted',
                           'in_progress',
                           'delivered',
                           'revision_requested',
                           'validated',
                           'paid'
                         )),
  amount_cents         BIGINT       NOT NULL DEFAULT 0,
  platform_fee_cents   BIGINT       NOT NULL DEFAULT 0,
  provider_payout_cents BIGINT      NOT NULL DEFAULT 0,
  deliverable_urls     TEXT[]       NOT NULL DEFAULT '{}',
  deliverable_notes    TEXT,
  revision_note        TEXT,
  payout_status        TEXT         NOT NULL DEFAULT 'pending'
                         CHECK (payout_status IN ('pending', 'processing', 'transferred', 'failed')),
  stripe_transfer_id   TEXT,
  payout_transferred_at TIMESTAMPTZ,
  accepted_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
  delivered_at         TIMESTAMPTZ,
  validated_at         TIMESTAMPTZ,
  created_at           TIMESTAMPTZ  NOT NULL DEFAULT now(),
  updated_at           TIMESTAMPTZ  NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE ON public.creative_missions TO authenticated;
GRANT ALL ON public.creative_missions TO service_role;
ALTER TABLE public.creative_missions ENABLE ROW LEVEL SECURITY;

-- ── 3. RLS policies creative_missions ────────────────────────────────────────

CREATE POLICY "Advertiser reads own creative missions"
  ON public.creative_missions FOR SELECT TO authenticated
  USING (auth.uid() = advertiser_id);

CREATE POLICY "Provider reads own creative missions"
  ON public.creative_missions FOR SELECT TO authenticated
  USING (auth.uid() = provider_id);

CREATE POLICY "Admin reads all creative missions"
  ON public.creative_missions FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- Provider crée la mission quand le devis est accepté
CREATE POLICY "Service role inserts creative missions"
  ON public.creative_missions FOR INSERT TO service_role
  WITH CHECK (true);

CREATE POLICY "Authenticated inserts own creative missions"
  ON public.creative_missions FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = advertiser_id OR auth.uid() = provider_id);

-- Provider peut mettre à jour le statut et déposer les livrables
CREATE POLICY "Provider updates own creative mission"
  ON public.creative_missions FOR UPDATE TO authenticated
  USING (auth.uid() = provider_id)
  WITH CHECK (
    auth.uid() = provider_id
    AND status IN ('in_progress', 'delivered', 'revision_requested')
  );

-- Annonceur peut valider
CREATE POLICY "Advertiser validates creative mission"
  ON public.creative_missions FOR UPDATE TO authenticated
  USING (auth.uid() = advertiser_id)
  WITH CHECK (
    auth.uid() = advertiser_id
    AND status IN ('delivered', 'revision_requested', 'validated')
  );

CREATE POLICY "Admin updates creative missions"
  ON public.creative_missions FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- ── 4. Trigger updated_at ─────────────────────────────────────────────────────

CREATE TRIGGER creative_missions_updated_at
  BEFORE UPDATE ON public.creative_missions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ── 5. Index ──────────────────────────────────────────────────────────────────

CREATE INDEX IF NOT EXISTS creative_missions_provider_idx
  ON public.creative_missions (provider_id, status);

CREATE INDEX IF NOT EXISTS creative_missions_advertiser_idx
  ON public.creative_missions (advertiser_id, status);

CREATE INDEX IF NOT EXISTS creative_missions_quote_idx
  ON public.creative_missions (quote_id);
