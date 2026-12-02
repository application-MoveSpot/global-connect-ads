CREATE OR REPLACE FUNCTION public.protect_campaign_request_insert_fields()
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

  NEW.payment_status := 'unpaid';
  NEW.paid_at := NULL;
  NEW.paid_amount_cents := NULL;
  NEW.owner_amount_cents := NULL;
  NEW.platform_fee_cents := NULL;
  NEW.payout_status := 'pending';
  NEW.stripe_transfer_id := NULL;
  NEW.status := 'pending';
  NEW.owner_response := 'pending';
  NEW.admin_notes := NULL;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS campaign_requests_a_protect_insert ON public.campaign_requests;
CREATE TRIGGER campaign_requests_a_protect_insert
  BEFORE INSERT ON public.campaign_requests
  FOR EACH ROW EXECUTE FUNCTION public.protect_campaign_request_insert_fields();

CREATE OR REPLACE FUNCTION public.protect_obstacle_report_fields()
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
    NEW.admin_validated := false;
    NEW.admin_validated_at := NULL;
    NEW.admin_notes := NULL;
    RETURN NEW;
  END IF;

  NEW.admin_validated := OLD.admin_validated;
  NEW.admin_validated_at := OLD.admin_validated_at;
  NEW.admin_notes := OLD.admin_notes;
  NEW.impact_start := OLD.impact_start;
  NEW.impact_end := OLD.impact_end;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS obstacle_reports_a_protect_fields ON public.obstacle_reports;
CREATE TRIGGER obstacle_reports_a_protect_fields
  BEFORE INSERT OR UPDATE ON public.obstacle_reports
  FOR EACH ROW EXECUTE FUNCTION public.protect_obstacle_report_fields();