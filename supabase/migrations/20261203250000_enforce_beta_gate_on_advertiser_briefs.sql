-- Migration: enforce_beta_gate_on_advertiser_briefs
-- Fixes: "Anyone can enter your private beta without approval"
--
-- Attack vector:
--   BetaGuard is client-side only. A user who visits while not logged in gets
--   status="allowed" (fail-open). When they sign in (SIGNED_IN event), the guard
--   ignores the event (to avoid an infinite refresh loop) and never re-checks
--   beta access. The user can then INSERT into advertiser_briefs because the
--   existing INSERT policy only checks auth.uid() = advertiser_id.
--
-- Fix: add check_beta_access() to the advertiser_briefs INSERT WITH CHECK clause.
--   check_beta_access() is a SECURITY DEFINER function that returns true when the
--   whitelist is empty (open to all) or the authenticated user's email is listed.
--   This enforces beta access server-side regardless of the client-side guard.

DROP POLICY IF EXISTS "Advertisers insert own briefs" ON public.advertiser_briefs;

CREATE POLICY "Advertisers insert own briefs"
  ON public.advertiser_briefs FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = advertiser_id
    AND check_beta_access()
  );
