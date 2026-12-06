-- 1. Admin rights require a completed second factor (aal2) for the caller's own session.
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT private.has_role(_user_id, _role)
     AND (
       _role <> 'admin'::public.app_role
       OR (SELECT auth.uid()) IS NULL
       OR (SELECT auth.uid()) IS DISTINCT FROM _user_id
       OR COALESCE((SELECT auth.jwt()) ->> 'aal', '') = 'aal2'
     )
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'
  ) AND COALESCE(auth.jwt() ->> 'aal', '') = 'aal2';
$$;

-- 2. AI briefs: the provider policy compared the quote with itself.
DROP POLICY IF EXISTS "Providers can read briefs linked to their quotes" ON public.ai_brief_data;
CREATE POLICY "Providers can read briefs linked to their quotes"
  ON public.ai_brief_data
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.service_quotes sq
      WHERE sq.ai_brief_id = ai_brief_data.id
        AND sq.provider_id = (SELECT auth.uid())
    )
  );

CREATE OR REPLACE FUNCTION public.protect_service_quote_links()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF current_setting('role', true) = 'service_role'
     OR session_user IN ('postgres', 'supabase_admin') THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    NEW.advertiser_id := OLD.advertiser_id;
    NEW.provider_id := OLD.provider_id;
    IF NEW.ai_brief_id IS DISTINCT FROM OLD.ai_brief_id
       AND (SELECT auth.uid()) IS DISTINCT FROM OLD.advertiser_id THEN
      NEW.ai_brief_id := OLD.ai_brief_id;
    END IF;
  END IF;

  IF NEW.ai_brief_id IS NOT NULL
     AND (TG_OP = 'INSERT' OR NEW.ai_brief_id IS DISTINCT FROM OLD.ai_brief_id) THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.ai_brief_data b
      WHERE b.id = NEW.ai_brief_id AND b.user_id = NEW.advertiser_id
    ) THEN
      RAISE EXCEPTION 'Ce brief ne vous appartient pas';
    END IF;
  END IF;

  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.protect_service_quote_links() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS service_quotes_a_protect_links ON public.service_quotes;
CREATE TRIGGER service_quotes_a_protect_links
  BEFORE INSERT OR UPDATE ON public.service_quotes
  FOR EACH ROW EXECUTE FUNCTION public.protect_service_quote_links();

-- 3. Owner profiles: payout destination and vigilance status are platform-managed.
CREATE OR REPLACE FUNCTION public.protect_owner_profile_fields()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF current_setting('role', true) = 'service_role'
     OR session_user IN ('postgres', 'supabase_admin')
     OR public.has_role(auth.uid(), 'admin') THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.stripe_connect_account_id := NULL;
    NEW.stripe_account_id := NULL;
    NEW.stripe_charges_enabled := false;
    NEW.stripe_payouts_enabled := false;
    NEW.stripe_details_submitted := false;
    NEW.stripe_onboarding_completed_at := NULL;
    NEW.stripe_requirements_due := '{}'::text[];
    NEW.vigilance_statut := 'NON_REQUIS';
    NEW.vigilance_gains_cumules_centimes := 0;
    NEW.vigilance_seuil_atteint_at := NULL;
    NEW.vigilance_date_verification := NULL;
  ELSE
    NEW.user_id := OLD.user_id;
    NEW.stripe_connect_account_id := OLD.stripe_connect_account_id;
    NEW.stripe_account_id := OLD.stripe_account_id;
    NEW.stripe_charges_enabled := OLD.stripe_charges_enabled;
    NEW.stripe_payouts_enabled := OLD.stripe_payouts_enabled;
    NEW.stripe_details_submitted := OLD.stripe_details_submitted;
    NEW.stripe_onboarding_completed_at := OLD.stripe_onboarding_completed_at;
    NEW.stripe_requirements_due := OLD.stripe_requirements_due;
    NEW.vigilance_statut := OLD.vigilance_statut;
    NEW.vigilance_gains_cumules_centimes := OLD.vigilance_gains_cumules_centimes;
    NEW.vigilance_seuil_atteint_at := OLD.vigilance_seuil_atteint_at;
    NEW.vigilance_date_verification := OLD.vigilance_date_verification;
  END IF;

  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS owner_profiles_a_protect_fields ON public.owner_profiles;
CREATE TRIGGER owner_profiles_a_protect_fields
  BEFORE INSERT OR UPDATE ON public.owner_profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_owner_profile_fields();

-- 4. Campaign requests: the price is computed from the vehicle and the dates.
CREATE OR REPLACE FUNCTION public.enforce_campaign_total_price()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_price_per_day numeric;
  v_days integer;
BEGIN
  IF current_setting('role', true) = 'service_role'
     OR session_user IN ('postgres', 'supabase_admin')
     OR public.has_role(auth.uid(), 'admin') THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    NEW.total_price := OLD.total_price;
    NEW.spot_price := OLD.spot_price;
    NEW.days_count := OLD.days_count;
    NEW.user_id := OLD.user_id;
    NEW.vehicle_id := OLD.vehicle_id;
    RETURN NEW;
  END IF;

  -- A campaign created by the proposal-acceptance trigger keeps its negotiated price.
  IF pg_trigger_depth() > 1 THEN
    RETURN NEW;
  END IF;

  IF NEW.vehicle_id IS NULL THEN
    NEW.total_price := NULL;
    NEW.spot_price := NULL;
    RETURN NEW;
  END IF;

  SELECT price_per_day INTO v_price_per_day
  FROM public.vehicles WHERE id = NEW.vehicle_id;

  IF v_price_per_day IS NULL THEN
    NEW.total_price := NULL;
    NEW.spot_price := NULL;
    RETURN NEW;
  END IF;

  IF NEW.start_date IS NOT NULL AND NEW.end_date IS NOT NULL AND NEW.end_date >= NEW.start_date THEN
    v_days := (NEW.end_date - NEW.start_date) + 1;
  ELSE
    v_days := GREATEST(COALESCE(NEW.days_count, 1), 1);
  END IF;

  NEW.days_count := v_days;
  NEW.spot_price := v_price_per_day;
  NEW.total_price := v_price_per_day * v_days;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.enforce_campaign_total_price() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_aa_enforce_campaign_total_price ON public.campaign_requests;
CREATE TRIGGER trg_aa_enforce_campaign_total_price
  BEFORE INSERT OR UPDATE ON public.campaign_requests
  FOR EACH ROW EXECUTE FUNCTION public.enforce_campaign_total_price();

-- 5. Vehicles: visitors only get the public listing columns.
REVOKE SELECT ON public.vehicles FROM anon;
GRANT SELECT (
  id, owner_id, type, name, description, format_publicitaire, surface_m2, km_per_day,
  zones, price_per_day, photos, status, created_at, updated_at, condition, brand, model,
  color, covering_zone
) ON public.vehicles TO anon;

-- 6. Proposals: only on a brief that is still open.
DROP POLICY IF EXISTS "Owners insert own proposals" ON public.brief_proposals;
CREATE POLICY "Owners insert own proposals"
  ON public.brief_proposals
  FOR INSERT TO authenticated
  WITH CHECK (
    owner_id IN (
      SELECT op.id FROM public.owner_profiles op WHERE op.user_id = (SELECT auth.uid())
    )
    AND EXISTS (
      SELECT 1 FROM public.advertiser_briefs b
      WHERE b.id = brief_proposals.brief_id AND b.status = 'open'
    )
  );

-- 7. Control photos: the stored photo location is written by the platform only.
CREATE OR REPLACE FUNCTION public.protect_control_photo_admin_fields()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF current_setting('role', true) = 'service_role' OR session_user IN ('postgres', 'supabase_admin')
     OR public.has_role(auth.uid(), 'admin') THEN
    RETURN NEW;
  END IF;
  IF NEW.driver_id IS DISTINCT FROM OLD.driver_id
     OR NEW.vehicle_id IS DISTINCT FROM OLD.vehicle_id
     OR NEW.campaign_request_id IS DISTINCT FROM OLD.campaign_request_id
     OR NEW.scheduled_at IS DISTINCT FROM OLD.scheduled_at
     OR NEW.deadline_at IS DISTINCT FROM OLD.deadline_at
     OR NEW.status IS DISTINCT FROM OLD.status
     OR NEW.submitted_at IS DISTINCT FROM OLD.submitted_at
     OR NEW.admin_validated IS DISTINCT FROM OLD.admin_validated
     OR NEW.admin_notes IS DISTINCT FROM OLD.admin_notes
     OR NEW.fraud_flags IS DISTINCT FROM OLD.fraud_flags
     OR NEW.photo_path IS DISTINCT FROM OLD.photo_path
     OR NEW.photo_lat IS DISTINCT FROM OLD.photo_lat
     OR NEW.photo_lng IS DISTINCT FROM OLD.photo_lng
     OR NEW.photo_accuracy IS DISTINCT FROM OLD.photo_accuracy THEN
    RAISE EXCEPTION 'Modification non autorisée';
  END IF;
  RETURN NEW;
END $$;

-- 8. Dynamic price estimate: signed-in users only.
REVOKE EXECUTE ON FUNCTION public.calculate_dynamic_campaign_price(numeric, uuid, date, date) FROM PUBLIC, anon;