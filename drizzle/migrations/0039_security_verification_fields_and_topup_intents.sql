-- 1. Prestataires : le résultat de la vérification IA des documents n'est écrit que par le serveur ou un admin.
CREATE OR REPLACE FUNCTION public.protect_provider_profile_fields()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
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
    NEW.docs_ai_status := NULL;
    NEW.docs_ai_report := NULL;
  ELSE
    NEW.user_id := OLD.user_id;
    NEW.status := OLD.status;
    NEW.admin_notes := OLD.admin_notes;
    NEW.stripe_subscription_id := OLD.stripe_subscription_id;
    NEW.stripe_customer_id := OLD.stripe_customer_id;
    NEW.stripe_subscription_status := OLD.stripe_subscription_status;
    NEW.stripe_subscription_period_end := OLD.stripe_subscription_period_end;
    NEW.docs_ai_status := OLD.docs_ai_status;
    NEW.docs_ai_report := OLD.docs_ai_report;
  END IF;
  RETURN NEW;
END $function$;

-- 2. Poseurs : la vérification RC Pro n'est écrite que par le serveur ou un admin.
CREATE OR REPLACE FUNCTION public.protect_payee_profile_fields()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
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
    NEW.rcpro_verified := false;
    NEW.rcpro_verified_at := NULL;
    NEW.rcpro_verified_by := NULL;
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
  NEW.rcpro_verified := OLD.rcpro_verified;
  NEW.rcpro_verified_at := OLD.rcpro_verified_at;
  NEW.rcpro_verified_by := OLD.rcpro_verified_by;

  -- Devenir poseur après coup exige une nouvelle certification.
  IF NEW.kind IS DISTINCT FROM OLD.kind
     AND NEW.kind IN ('installer', 'both')
     AND OLD.kind NOT IN ('installer', 'both') THEN
    NEW.certification_status := 'pending';
  END IF;

  RETURN NEW;
END $function$;

-- 3. Véhicules : la vérification d'assurance auto n'est écrite que par le serveur ou un admin.
CREATE OR REPLACE FUNCTION public.protect_vehicle_admin_fields()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
BEGIN
  IF current_setting('role', true) = 'service_role' OR session_user IN ('postgres', 'supabase_admin')
     OR public.has_role(auth.uid(), 'admin') THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.status := 'pending';
    NEW.admin_notes := NULL;
    NEW.auto_insurance_verified := false;
    NEW.auto_insurance_verified_at := NULL;
    NEW.auto_insurance_verified_by := NULL;
  ELSE
    NEW.status := OLD.status;
    NEW.admin_notes := OLD.admin_notes;
    NEW.owner_id := OLD.owner_id;
    NEW.auto_insurance_verified := OLD.auto_insurance_verified;
    NEW.auto_insurance_verified_at := OLD.auto_insurance_verified_at;
    NEW.auto_insurance_verified_by := OLD.auto_insurance_verified_by;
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
END $function$;

-- 4. Clés d'accès : au plus 5 clés actives par compte, appliqué par la base.
CREATE OR REPLACE FUNCTION public.enforce_api_key_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.revoked_at IS NOT NULL THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE' AND OLD.revoked_at IS NULL AND NEW.user_id = OLD.user_id THEN
    RETURN NEW;
  END IF;
  PERFORM pg_advisory_xact_lock(hashtext('api_keys:' || NEW.user_id::text));
  IF (SELECT count(*) FROM public.api_keys k
      WHERE k.user_id = NEW.user_id AND k.revoked_at IS NULL AND k.id <> NEW.id) >= 5 THEN
    RAISE EXCEPTION 'Maximum 5 clés actives par compte.';
  END IF;
  RETURN NEW;
END $function$;
REVOKE ALL ON FUNCTION public.enforce_api_key_limit() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS api_keys_enforce_limit ON public.api_keys;
CREATE TRIGGER api_keys_enforce_limit
  BEFORE INSERT OR UPDATE ON public.api_keys
  FOR EACH ROW EXECUTE FUNCTION public.enforce_api_key_limit();

-- 5. Recharges Mobile Money créées par le serveur : la notification de paiement
--    n'est traitée que pour une transaction présente ici.
CREATE TABLE public.cinetpay_topup_intents (
  transaction_id text PRIMARY KEY,
  user_id uuid NOT NULL,
  amount_xof integer NOT NULL,
  amount_eur_cents integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.cinetpay_topup_intents TO service_role;
ALTER TABLE public.cinetpay_topup_intents ENABLE ROW LEVEL SECURITY;
CREATE INDEX cinetpay_topup_intents_user_idx ON public.cinetpay_topup_intents (user_id, created_at DESC);