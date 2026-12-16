-- ============================================================
-- Migration : security — referral self-referral guard
-- Prevents referrer = referee circular referrals and
-- hardens credit_advertiser_referral against double-credit.
-- ============================================================

-- 1. Constraint: a user cannot refer themselves
ALTER TABLE public.advertiser_referral_rewards
  DROP CONSTRAINT IF EXISTS no_self_referral;

ALTER TABLE public.advertiser_referral_rewards
  ADD CONSTRAINT no_self_referral CHECK (referrer_id <> referee_id);

-- 2. Replace credit_advertiser_referral with hardened version:
--    - Verifies status is still 'pending' before update (idempotent guard)
--    - Uses FOR UPDATE to avoid race conditions
CREATE OR REPLACE FUNCTION public.credit_advertiser_referral(
  p_referee_user_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_reward RECORD;
BEGIN
  -- Lock the pending reward row to avoid concurrent double-credits
  SELECT r.*, ap_ref.user_id AS referrer_user_id
  INTO v_reward
  FROM public.advertiser_referral_rewards r
  JOIN public.advertiser_profiles ap_fil ON ap_fil.id = r.referee_id
  JOIN public.advertiser_profiles ap_ref ON ap_ref.id = r.referrer_id
  WHERE ap_fil.user_id = p_referee_user_id
    AND r.status = 'pending'
  LIMIT 1
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Aucune récompense de parrainage en attente pour cet utilisateur';
  END IF;

  -- Guard: referrer cannot be the same user as referee (redundant with CHECK but explicit)
  IF v_reward.referrer_user_id = p_referee_user_id THEN
    RAISE EXCEPTION 'Auto-parrainage interdit'
      USING ERRCODE = 'P0001';
  END IF;

  -- Atomic status flip — only proceeds if still 'pending' (safe against replays)
  UPDATE public.advertiser_referral_rewards
  SET status      = 'credited',
      credited_at = now()
  WHERE id = v_reward.id
    AND status = 'pending';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Récompense déjà créditée (double-envoi détecté)'
      USING ERRCODE = 'P0001';
  END IF;

  -- Credit the referrer's wallet
  IF v_reward.reward_cents > 0 THEN
    PERFORM public.apply_wallet_transaction(
      p_user_id      => v_reward.referrer_user_id,
      p_kind         => 'referral_credit',
      p_amount_cents => v_reward.reward_cents,
      p_description  => 'Bonus parrainage annonceur filleul #' || v_reward.id::text
    );
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.credit_advertiser_referral(uuid) FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION public.credit_advertiser_referral(uuid) TO service_role;

-- 3. Notify PostgREST to reload schema
NOTIFY pgrst, 'reload schema';
