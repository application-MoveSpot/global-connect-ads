-- Migration: revoke_price_insert_on_campaign_requests
-- Supplementary hardening for: "Any signed-in user can underpay for campaign bookings"
--
-- Context:
--   The trg_aa_enforce_campaign_total_price BEFORE INSERT trigger (applied via
--   20261203200000_enforce_campaign_total_price.sql) already overwrites spot_price
--   and total_price with the authoritative values from vehicles.price_per_day.
--   This migration adds a column-level privilege restriction so that the authenticated
--   role cannot even supply these columns in an INSERT — causing an immediate
--   "insufficient privilege" error on any direct API call that includes them.
--
--   The server function (create-campaign-request.functions.ts) no longer sends
--   spot_price or total_price in the INSERT payload; the trigger sets them.
--   The service_role (supabaseAdmin) retains full access for admin operations.

REVOKE INSERT (spot_price, total_price)
  ON public.campaign_requests
  FROM authenticated;
