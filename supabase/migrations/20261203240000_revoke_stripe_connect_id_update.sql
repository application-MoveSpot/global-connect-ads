-- Migration: revoke_stripe_connect_id_update
-- Fixes: "Any signed-in owner can redirect campaign payouts"
--
-- Attack vector:
--   The "Owners can update own profile" RLS policy allows an owner to UPDATE
--   any column of their owner_profiles row, including stripe_connect_account_id.
--   Before the first payout, process-campaign-payout reads this column to create
--   the owner_wallets row. An owner can change stripe_connect_account_id right
--   before their first payout trigger → funds are transferred to the attacker's
--   Stripe account.
--
-- Fix: revoke column-level UPDATE on stripe_connect_account_id from authenticated.
--   The column is set exclusively via service_role (createServerFn → supabaseAdmin)
--   in the Stripe Connect onboarding flow (payments.functions.ts, payee.functions.ts)
--   and by the stripe-connect-webhook edge function. Neither path uses the client SDK.

REVOKE UPDATE (stripe_connect_account_id)
  ON public.owner_profiles
  FROM authenticated;
