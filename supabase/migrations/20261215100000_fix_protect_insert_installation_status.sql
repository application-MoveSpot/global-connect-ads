-- Fix: protect_campaign_request_insert_fields() ne réinitialisait pas
-- installation_status ni creative_files, permettant à un utilisateur de soumettre
-- installation_status='approved' ou des creative_files arbitraires à l'INSERT.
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

  NEW.payment_status      := 'unpaid';
  NEW.paid_at             := NULL;
  NEW.paid_amount_cents   := NULL;
  NEW.owner_amount_cents  := NULL;
  NEW.platform_fee_cents  := NULL;
  NEW.payout_status       := 'pending';
  NEW.stripe_transfer_id  := NULL;
  NEW.status              := 'pending';
  NEW.owner_response      := 'pending';
  NEW.admin_notes         := NULL;
  NEW.installation_status := 'pending';
  NEW.creative_files      := '[]'::jsonb;
  RETURN NEW;
END;
$$;
