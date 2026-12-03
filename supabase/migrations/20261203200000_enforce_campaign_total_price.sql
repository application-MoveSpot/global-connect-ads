-- Migration: enforce_campaign_total_price
-- Fixes: "Any signed-in user can underpay for campaign bookings"
--
-- Attack vector: a caller can INSERT into campaign_requests with an arbitrary
-- total_price (or spot_price). settle_campaign_from_wallet reads that stored
-- value as the debit amount, so a user could pay 0 for a campaign.
--
-- Fix: a BEFORE INSERT OR UPDATE trigger that overwrites total_price and
-- spot_price with the authoritative value from vehicles.price_per_day.
-- The trigger runs server-side and cannot be bypassed by any client payload.
-- If vehicle_id is NULL or the vehicle does not exist, the existing
-- auto_validate trigger already rejects the row (status = 'rejected').

CREATE OR REPLACE FUNCTION public.enforce_campaign_total_price()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_price_per_day NUMERIC;
  v_days          INTEGER;
BEGIN
  -- Only enforce when vehicle_id is present (auto_validate rejects NULL vehicle_id anyway)
  IF NEW.vehicle_id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT price_per_day
    INTO v_price_per_day
    FROM public.vehicles
   WHERE id = NEW.vehicle_id;

  -- If vehicle not found, let auto_validate handle the rejection
  IF v_price_per_day IS NULL THEN
    RETURN NEW;
  END IF;

  v_days := GREATEST(
    COALESCE(NEW.days_count, 1),
    CASE
      WHEN NEW.start_date IS NOT NULL AND NEW.end_date IS NOT NULL
        THEN (NEW.end_date - NEW.start_date)::integer + 1
      ELSE 1
    END
  );

  -- Overwrite caller-supplied values with server-computed ones
  NEW.spot_price  := v_price_per_day;
  NEW.total_price := v_price_per_day * v_days;

  RETURN NEW;
END;
$$;

-- Runs BEFORE auto_validate (alphabetically 'aa_' < 'auto_')
-- so the corrected price is visible to any subsequent trigger logic.
DROP TRIGGER IF EXISTS trg_aa_enforce_campaign_total_price ON public.campaign_requests;
CREATE TRIGGER trg_aa_enforce_campaign_total_price
  BEFORE INSERT OR UPDATE OF vehicle_id, days_count, start_date, end_date, total_price, spot_price
  ON public.campaign_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_campaign_total_price();

-- Revoke direct calls; the trigger fires automatically without EXECUTE permission
REVOKE ALL ON FUNCTION public.enforce_campaign_total_price() FROM PUBLIC, anon, authenticated;
