-- Ajoute 'referral_credit' aux valeurs autorisées pour wallet_transactions.kind
-- Nécessaire pour la fonction credit_advertiser_referral

ALTER TABLE public.wallet_transactions
  DROP CONSTRAINT IF EXISTS wallet_transactions_kind_check;

ALTER TABLE public.wallet_transactions
  ADD CONSTRAINT wallet_transactions_kind_check
  CHECK (kind = ANY (ARRAY[
    'topup'::text,
    'campaign_debit'::text,
    'refund'::text,
    'admin_adjustment'::text,
    'referral_credit'::text
  ]));
