-- Migration : rôle créateur (vidéaste / graphiste)
-- Ajoute le type app_role 'createur', la table createur_profiles,
-- et les colonnes créatif sur campaign_requests.

-- 1. Nouveau rôle
ALTER TYPE app_role ADD VALUE IF NOT EXISTS 'createur';

-- 2. Table profil créateur
CREATE TABLE IF NOT EXISTS createur_profiles (
  id                        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                   uuid NOT NULL UNIQUE REFERENCES auth.users ON DELETE CASCADE,
  full_name                 text NOT NULL,
  company                   text NOT NULL DEFAULT '',
  email                     text NOT NULL,
  phone                     text,
  siret                     text,
  description               text NOT NULL DEFAULT '',
  -- ['video', 'graphisme', 'photo', 'motion_design', 'illustration']
  specialties               text[] NOT NULL DEFAULT '{}',
  portfolio_urls            text[] NOT NULL DEFAULT '{}',
  showreel_url              text,
  coverage_areas            text[] NOT NULL DEFAULT '{}',
  -- Tarif indicatif HT par projet (centimes)
  default_rate_cents        integer,
  status                    text NOT NULL DEFAULT 'pending'
                              CHECK (status IN ('pending','approved','rejected','suspended')),
  stripe_connect_id         text,
  stripe_connect_onboarded  boolean NOT NULL DEFAULT false,
  stripe_customer_id        text,
  rc_pro_url                text,
  kbis_url                  text,
  logo_url                  text,
  website                   text,
  admin_notes               text,
  marketing_consent         boolean NOT NULL DEFAULT false,
  marketing_consent_at      timestamptz,
  terms_accepted_at         timestamptz,
  privacy_accepted_at       timestamptz,
  created_at                timestamptz NOT NULL DEFAULT now(),
  updated_at                timestamptz NOT NULL DEFAULT now()
);

-- RLS
ALTER TABLE createur_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "createur_profiles: own row"
  ON createur_profiles FOR ALL
  USING (auth.uid() = user_id);

CREATE POLICY "createur_profiles: admin full"
  ON createur_profiles FOR ALL
  USING (has_role(auth.uid(), 'admin'));

-- 3. Colonnes créatif sur campaign_requests
ALTER TABLE campaign_requests
  ADD COLUMN IF NOT EXISTS creative_cost_cents      integer,
  ADD COLUMN IF NOT EXISTS creative_ownership       text
    CHECK (creative_ownership IN ('movespot','advertiser'))
    DEFAULT 'movespot',
  ADD COLUMN IF NOT EXISTS createur_user_id         uuid
    REFERENCES auth.users,
  ADD COLUMN IF NOT EXISTS creative_payout_status   text
    CHECK (creative_payout_status IN ('none','pending','paid'))
    DEFAULT 'none',
  ADD COLUMN IF NOT EXISTS creative_stripe_transfer_id text;

-- Index
CREATE INDEX IF NOT EXISTS idx_campaign_requests_createur
  ON campaign_requests (createur_user_id)
  WHERE createur_user_id IS NOT NULL;

-- Trigger updated_at
CREATE OR REPLACE FUNCTION update_createur_profiles_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE TRIGGER trg_createur_profiles_updated_at
  BEFORE UPDATE ON createur_profiles
  FOR EACH ROW EXECUTE FUNCTION update_createur_profiles_updated_at();
