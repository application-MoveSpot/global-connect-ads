CREATE OR REPLACE FUNCTION public.protect_commercial_profile_fields()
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
    NEW.commission_rate := 0.25;
    NEW.active := true;
  ELSE
    NEW.user_id := OLD.user_id;
    NEW.commission_rate := OLD.commission_rate;
    NEW.active := OLD.active;
    NEW.referral_code := OLD.referral_code;
  END IF;
  RETURN NEW;
END $function$;
REVOKE ALL ON FUNCTION public.protect_commercial_profile_fields() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS commercial_profiles_a_protect_fields ON public.commercial_profiles;
CREATE TRIGGER commercial_profiles_a_protect_fields
  BEFORE INSERT OR UPDATE ON public.commercial_profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_commercial_profile_fields();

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
    NEW.stripe_connect_id := NULL;
    NEW.stripe_connect_onboarded := false;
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
    NEW.stripe_connect_id := OLD.stripe_connect_id;
    NEW.stripe_connect_onboarded := OLD.stripe_connect_onboarded;
  END IF;
  RETURN NEW;
END $function$;