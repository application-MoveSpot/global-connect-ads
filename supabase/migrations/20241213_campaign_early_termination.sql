-- Garde-fou résiliation anticipée des campagnes
-- Protège la trésorerie MoveSpot contre l'annulation avant amortissement du coût poseur.

ALTER TABLE campaign_requests
  -- Coût total poseur avancé par MoveSpot (pose + dépose) en centimes HT
  ADD COLUMN IF NOT EXISTS installer_total_cost_cents integer DEFAULT 65000,

  -- Pénalité calculée au moment de la résiliation (centimes HT, 0 si déjà amorti)
  ADD COLUMN IF NOT EXISTS early_termination_penalty_cents integer,

  -- Horodatage de la résiliation anticipée
  ADD COLUMN IF NOT EXISTS cancelled_at timestamptz,

  -- Raison de résiliation (texte libre annonceur)
  ADD COLUMN IF NOT EXISTS cancellation_reason text,

  -- Statut Stripe du paiement de la pénalité
  ADD COLUMN IF NOT EXISTS penalty_payment_status text
    CHECK (penalty_payment_status IN ('none','pending','paid','waived'))
    DEFAULT 'none',

  -- Intent Stripe pour le paiement de la pénalité
  ADD COLUMN IF NOT EXISTS penalty_stripe_payment_intent_id text;

-- Index pour requêtes admin sur pénalités en attente
CREATE INDEX IF NOT EXISTS idx_campaign_requests_penalty_pending
  ON campaign_requests (penalty_payment_status)
  WHERE penalty_payment_status = 'pending';

-- Commentaires métier
COMMENT ON COLUMN campaign_requests.installer_total_cost_cents IS
  'Coût MoveSpot avancé pour pose+dépose du vinyle (centimes HT). Défaut 65000 = 650 €.';
COMMENT ON COLUMN campaign_requests.early_termination_penalty_cents IS
  'Pénalité de résiliation anticipée = max(0, installer_cost - marge_récupérée). 0 si campagne assez longue.';
COMMENT ON COLUMN campaign_requests.penalty_payment_status IS
  'none: pas de pénalité | pending: à encaisser | paid: encaissée | waived: annulée par admin';
