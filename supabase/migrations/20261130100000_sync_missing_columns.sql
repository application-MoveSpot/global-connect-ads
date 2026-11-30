-- ─────────────────────────────────────────────────────────────────────────────
-- Sync colonnes manquantes dans l'environnement Lovable Cloud
-- Toutes les instructions sont idempotentes (ADD COLUMN IF NOT EXISTS)
-- ─────────────────────────────────────────────────────────────────────────────

-- ── 1. emplacement_support ────────────────────────────────────────────────────

ALTER TABLE public.advertiser_briefs
  ADD COLUMN IF NOT EXISTS emplacement_support text;

ALTER TABLE public.campaign_requests
  ADD COLUMN IF NOT EXISTS emplacement_support text;

ALTER TABLE public.installation_missions
  ADD COLUMN IF NOT EXISTS emplacement_support text;

-- ── 2. Vérification assurance auto (vehicles) ─────────────────────────────────

ALTER TABLE public.vehicles
  ADD COLUMN IF NOT EXISTS auto_insurance_verified    boolean               NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS auto_insurance_doc_url     text,
  ADD COLUMN IF NOT EXISTS auto_insurance_expires_at  timestamptz,
  ADD COLUMN IF NOT EXISTS auto_insurance_verified_at timestamptz,
  ADD COLUMN IF NOT EXISTS auto_insurance_verified_by uuid REFERENCES auth.users(id) ON DELETE SET NULL;

-- ── 3. RC Pro prestataires (payee_profiles) ───────────────────────────────────

ALTER TABLE public.payee_profiles
  ADD COLUMN IF NOT EXISTS rcpro_verified    boolean               NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS rcpro_doc_url     text,
  ADD COLUMN IF NOT EXISTS rcpro_expires_at  timestamptz,
  ADD COLUMN IF NOT EXISTS rcpro_verified_at timestamptz,
  ADD COLUMN IF NOT EXISTS rcpro_verified_by uuid REFERENCES auth.users(id) ON DELETE SET NULL;

-- ── 4. Showreel + Stripe Connect (provider_profiles) ─────────────────────────

ALTER TABLE public.provider_profiles
  ADD COLUMN IF NOT EXISTS showreel_url              text,
  ADD COLUMN IF NOT EXISTS stripe_connect_id         text,
  ADD COLUMN IF NOT EXISTS stripe_connect_onboarded  boolean NOT NULL DEFAULT false;
