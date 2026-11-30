-- ───────── payee_profiles : certification, statut et champs Stripe réservés au serveur / admin
CREATE OR REPLACE FUNCTION public.protect_payee_profile_fields()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF current_setting('role', true) = 'service_role' OR session_user IN ('postgres', 'supabase_admin')
     OR public.has_role(auth.uid(), 'admin') THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.certification_status := 'pending';
    NEW.certification_notes := NULL;
    NEW.status := 'pending';
    NEW.stripe_account_id := NULL;
    NEW.stripe_connect_account_id := NULL;
    NEW.stripe_charges_enabled := false;
    NEW.stripe_payouts_enabled := false;
    NEW.stripe_details_submitted := false;
    NEW.stripe_onboarding_completed_at := NULL;
    RETURN NEW;
  END IF;

  NEW.user_id := OLD.user_id;
  NEW.certification_status := OLD.certification_status;
  NEW.certification_notes := OLD.certification_notes;
  NEW.status := OLD.status;
  NEW.stripe_account_id := OLD.stripe_account_id;
  NEW.stripe_connect_account_id := OLD.stripe_connect_account_id;
  NEW.stripe_charges_enabled := OLD.stripe_charges_enabled;
  NEW.stripe_payouts_enabled := OLD.stripe_payouts_enabled;
  NEW.stripe_details_submitted := OLD.stripe_details_submitted;
  NEW.stripe_onboarding_completed_at := OLD.stripe_onboarding_completed_at;

  -- Devenir poseur après coup exige une nouvelle certification.
  IF NEW.kind IS DISTINCT FROM OLD.kind
     AND NEW.kind IN ('installer', 'both')
     AND OLD.kind NOT IN ('installer', 'both') THEN
    NEW.certification_status := 'pending';
  END IF;

  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS payee_profiles_a_protect_fields ON public.payee_profiles;
CREATE TRIGGER payee_profiles_a_protect_fields
  BEFORE INSERT OR UPDATE ON public.payee_profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_payee_profile_fields();

-- ───────── vehicles : statut / notes admin réservés, chauffeur rattaché au même propriétaire
CREATE OR REPLACE FUNCTION public.protect_vehicle_admin_fields()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF current_setting('role', true) = 'service_role' OR session_user IN ('postgres', 'supabase_admin')
     OR public.has_role(auth.uid(), 'admin') THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.status := 'pending';
    NEW.admin_notes := NULL;
  ELSE
    NEW.status := OLD.status;
    NEW.admin_notes := OLD.admin_notes;
    NEW.owner_id := OLD.owner_id;
  END IF;

  IF NEW.driver_id IS NOT NULL
     AND (TG_OP = 'INSERT' OR NEW.driver_id IS DISTINCT FROM OLD.driver_id) THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.drivers d
      WHERE d.id = NEW.driver_id AND d.owner_id = NEW.owner_id
    ) THEN
      RAISE EXCEPTION 'Ce chauffeur n''appartient pas à votre flotte';
    END IF;
  END IF;

  RETURN NEW;
END $$;

-- Nommé pour s'exécuter avant vehicles_auto_reject_bad_condition (ordre alphabétique).
DROP TRIGGER IF EXISTS vehicles_a_protect_admin_fields ON public.vehicles;
CREATE TRIGGER vehicles_a_protect_admin_fields
  BEFORE INSERT OR UPDATE ON public.vehicles
  FOR EACH ROW EXECUTE FUNCTION public.protect_vehicle_admin_fields();

-- ───────── brief_proposals : qui peut changer le statut, véhicule lié au propriétaire
CREATE OR REPLACE FUNCTION public.protect_brief_proposal_fields()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
DECLARE
  v_is_advertiser boolean;
  v_is_owner boolean;
BEGIN
  IF current_setting('role', true) = 'service_role' OR session_user IN ('postgres', 'supabase_admin')
     OR public.has_role(auth.uid(), 'admin') THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT'
     OR NEW.vehicle_id IS DISTINCT FROM OLD.vehicle_id
     OR NEW.owner_id IS DISTINCT FROM OLD.owner_id THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.vehicles v
      WHERE v.id = NEW.vehicle_id AND v.owner_id = NEW.owner_id
    ) THEN
      RAISE EXCEPTION 'Ce véhicule n''appartient pas à votre flotte';
    END IF;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.status := 'pending';
    RETURN NEW;
  END IF;

  v_is_owner := EXISTS (
    SELECT 1 FROM public.owner_profiles o
    WHERE o.id = OLD.owner_id AND o.user_id = auth.uid()
  );
  v_is_advertiser := EXISTS (
    SELECT 1 FROM public.advertiser_briefs b
    WHERE b.id = OLD.brief_id AND b.advertiser_id = auth.uid()
  );

  NEW.brief_id := OLD.brief_id;
  IF NOT v_is_owner THEN
    NEW.price_per_day := OLD.price_per_day;
    NEW.vehicle_id := OLD.vehicle_id;
    NEW.owner_id := OLD.owner_id;
    NEW.message := OLD.message;
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF v_is_advertiser AND OLD.status = 'pending' AND NEW.status IN ('accepted', 'rejected') THEN
      NULL;
    ELSIF v_is_owner AND OLD.status = 'pending' AND NEW.status = 'withdrawn' THEN
      NULL;
    ELSE
      RAISE EXCEPTION 'Changement de statut non autorisé pour cette proposition';
    END IF;
  END IF;

  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS brief_proposals_a_protect_fields ON public.brief_proposals;
CREATE TRIGGER brief_proposals_a_protect_fields
  BEFORE INSERT OR UPDATE ON public.brief_proposals
  FOR EACH ROW EXECUTE FUNCTION public.protect_brief_proposal_fields();

-- ───────── provider_profiles : statut et abonnement réservés
CREATE OR REPLACE FUNCTION public.protect_provider_profile_fields()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF current_setting('role', true) = 'service_role' OR session_user IN ('postgres', 'supabase_admin')
     OR public.has_role(auth.uid(), 'admin') THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.status := 'pending';
    NEW.admin_notes := NULL;
    NEW.stripe_subscription_id := NULL;
    NEW.stripe_customer_id := NULL;
    NEW.stripe_subscription_status := NULL;
    NEW.stripe_subscription_period_end := NULL;
  ELSE
    NEW.user_id := OLD.user_id;
    NEW.status := OLD.status;
    NEW.admin_notes := OLD.admin_notes;
    NEW.stripe_subscription_id := OLD.stripe_subscription_id;
    NEW.stripe_customer_id := OLD.stripe_customer_id;
    NEW.stripe_subscription_status := OLD.stripe_subscription_status;
    NEW.stripe_subscription_period_end := OLD.stripe_subscription_period_end;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS provider_profiles_a_protect_fields ON public.provider_profiles;
CREATE TRIGGER provider_profiles_a_protect_fields
  BEFORE INSERT OR UPDATE ON public.provider_profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_provider_profile_fields();

-- ───────── partner_profiles : statut et abonnement réservés
CREATE OR REPLACE FUNCTION public.protect_partner_profile_fields()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF current_setting('role', true) = 'service_role' OR session_user IN ('postgres', 'supabase_admin')
     OR public.has_role(auth.uid(), 'admin') THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.status := 'pending';
    NEW.stripe_subscription_id := NULL;
    NEW.stripe_customer_id := NULL;
    NEW.stripe_subscription_status := NULL;
    NEW.stripe_subscription_period_end := NULL;
  ELSE
    NEW.user_id := OLD.user_id;
    NEW.status := OLD.status;
    NEW.stripe_subscription_id := OLD.stripe_subscription_id;
    NEW.stripe_customer_id := OLD.stripe_customer_id;
    NEW.stripe_subscription_status := OLD.stripe_subscription_status;
    NEW.stripe_subscription_period_end := OLD.stripe_subscription_period_end;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS partner_profiles_a_protect_fields ON public.partner_profiles;
CREATE TRIGGER partner_profiles_a_protect_fields
  BEFORE INSERT OR UPDATE ON public.partner_profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_partner_profile_fields();

-- ───────── control_photo_requests : le statut n'est plus modifiable par le chauffeur
CREATE OR REPLACE FUNCTION public.protect_control_photo_admin_fields()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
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
     OR NEW.fraud_flags IS DISTINCT FROM OLD.fraud_flags THEN
    RAISE EXCEPTION 'Modification non autorisée';
  END IF;
  RETURN NEW;
END $$;

-- ───────── bank_transfer_requests : distinguer recharge (utilisateur) et versement (serveur)
ALTER TABLE public.bank_transfer_requests
  ADD COLUMN IF NOT EXISTS kind text NOT NULL DEFAULT 'topup';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'bank_transfer_requests_kind_check'
  ) THEN
    ALTER TABLE public.bank_transfer_requests
      ADD CONSTRAINT bank_transfer_requests_kind_check CHECK (kind IN ('topup', 'payout'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS bank_transfer_requests_kind_status_idx
  ON public.bank_transfer_requests (kind, status);

CREATE OR REPLACE FUNCTION public.protect_bank_transfer_request_fields()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF current_setting('role', true) = 'service_role' OR session_user IN ('postgres', 'supabase_admin')
     OR public.has_role(auth.uid(), 'admin') THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.kind := 'topup';
    NEW.status := 'pending';
    NEW.stripe_account_id := NULL;
    NEW.stripe_transfer_id := NULL;
    NEW.failure_reason := NULL;
    NEW.admin_notes := NULL;
    NEW.reviewed_at := NULL;
    RETURN NEW;
  END IF;

  NEW.kind := OLD.kind;
  NEW.user_id := OLD.user_id;
  NEW.amount_cents := OLD.amount_cents;
  NEW.currency := OLD.currency;
  NEW.reference := OLD.reference;
  NEW.campaign_request_id := OLD.campaign_request_id;
  NEW.stripe_account_id := OLD.stripe_account_id;
  NEW.stripe_transfer_id := OLD.stripe_transfer_id;
  NEW.failure_reason := OLD.failure_reason;
  NEW.admin_notes := OLD.admin_notes;
  NEW.reviewed_at := OLD.reviewed_at;

  IF OLD.kind <> 'topup' THEN
    RAISE EXCEPTION 'Modification non autorisée';
  END IF;
  IF NEW.status IS DISTINCT FROM OLD.status
     AND NOT (OLD.status = 'pending' AND NEW.status = 'submitted') THEN
    RAISE EXCEPTION 'Changement de statut non autorisé';
  END IF;

  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS bank_transfer_requests_a_protect_fields ON public.bank_transfer_requests;
CREATE TRIGGER bank_transfer_requests_a_protect_fields
  BEFORE INSERT OR UPDATE ON public.bank_transfer_requests
  FOR EACH ROW EXECUTE FUNCTION public.protect_bank_transfer_request_fields();

-- Les fonctions de déclencheur ne sont pas appelables directement.
REVOKE ALL ON FUNCTION public.protect_payee_profile_fields() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.protect_vehicle_admin_fields() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.protect_brief_proposal_fields() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.protect_provider_profile_fields() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.protect_partner_profile_fields() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.protect_bank_transfer_request_fields() FROM PUBLIC, anon, authenticated;

-- ───────── Ancienne fonction de paiement : montant choisi par l'appelant → serveur uniquement
REVOKE ALL ON FUNCTION public.process_campaign_wallet_payment(uuid, numeric, uuid, date, date)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.process_campaign_wallet_payment(uuid, numeric, uuid, date, date)
  TO service_role;

-- ───────── Disponibilités : utilisateurs connectés, véhicules approuvés uniquement
CREATE OR REPLACE FUNCTION public.get_vehicle_booked_periods(p_vehicle_id uuid)
RETURNS TABLE(start_date date, end_date date)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO ''
AS $$
  SELECT cr.start_date, cr.end_date
  FROM public.campaign_requests AS cr
  JOIN public.vehicles AS v ON v.id = cr.vehicle_id
  WHERE cr.vehicle_id = p_vehicle_id
    AND v.status = 'approved'
    AND (SELECT auth.uid()) IS NOT NULL
    AND cr.status IN ('approved', 'paid', 'pending', 'completed')
    AND cr.end_date >= CURRENT_DATE
    AND cr.start_date IS NOT NULL
    AND cr.end_date IS NOT NULL
  ORDER BY cr.start_date;
$$;

REVOKE ALL ON FUNCTION public.get_vehicle_booked_periods(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_vehicle_booked_periods(uuid) TO authenticated, service_role;