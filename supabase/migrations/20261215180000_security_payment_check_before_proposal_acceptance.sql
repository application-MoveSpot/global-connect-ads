-- Security: require sufficient wallet balance before accepting a brief proposal
-- ============================================================================
-- The handle_proposal_acceptance trigger previously created a campaign_request
-- (booking vehicle dates) without verifying that the advertiser had paid or had
-- enough balance. An advertiser could accept any proposal for free, locking out
-- competing advertisers from those vehicle dates.
--
-- Fix: at the top of the trigger, check the advertiser's wallet balance against
-- the campaign total. If insufficient, RAISE EXCEPTION rolls back the UPDATE
-- (status stays 'pending') and the error surfaces to the app/client.

CREATE OR REPLACE FUNCTION public.handle_proposal_acceptance()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_brief        public.advertiser_briefs%ROWTYPE;
  v_vehicle      public.vehicles%ROWTYPE;
  v_advertiser   public.advertiser_profiles%ROWTYPE;
  v_email        text;
  v_days         integer;
  v_total_cents  bigint;
  v_balance      bigint;
BEGIN
  -- Only handle the transition to 'accepted' (idempotent guard)
  IF NEW.status <> 'accepted' OR OLD.status = 'accepted' THEN
    RETURN NEW;
  END IF;

  SELECT * INTO v_brief      FROM public.advertiser_briefs   WHERE id = NEW.brief_id;
  SELECT * INTO v_vehicle    FROM public.vehicles             WHERE id = NEW.vehicle_id;
  SELECT * INTO v_advertiser FROM public.advertiser_profiles WHERE user_id = v_brief.advertiser_id;
  SELECT email INTO v_email  FROM auth.users                 WHERE id = v_brief.advertiser_id;

  v_days       := COALESCE(v_brief.days_count, (v_brief.end_date - v_brief.start_date + 1));
  v_total_cents := ROUND(NEW.price_per_day * v_days * 100);

  -- ── Payment guard ───────────────────────────────────────────────────────────
  -- Reject the acceptance when the advertiser's wallet cannot cover the total.
  -- This rolls back the status UPDATE; the app must ask the user to top up first.
  SELECT COALESCE(w.balance_cents, 0)
    INTO v_balance
    FROM public.wallets w
   WHERE w.user_id = v_brief.advertiser_id;

  IF v_balance < v_total_cents THEN
    RAISE EXCEPTION
      'Solde insuffisant pour accepter cette proposition. '
      'Solde actuel : %.2f €, montant requis : %.2f €. '
      'Rechargez votre portefeuille avant de confirmer.',
      (v_balance  / 100.0),
      (v_total_cents / 100.0)
    USING ERRCODE = 'P0001';   -- raise_exception — surfaces cleanly to PostgREST
  END IF;
  -- ────────────────────────────────────────────────────────────────────────────

  -- Create campaign request (auto_validate trigger will handle status)
  INSERT INTO public.campaign_requests (
    spot_id, spot_name, spot_location, spot_price,
    company, email, message,
    vehicle_id, user_id,
    start_date, end_date, days_count, total_price,
    route_zones, creative_files
  ) VALUES (
    NEW.vehicle_id::text,
    v_vehicle.name,
    array_to_string(v_brief.zones, ', '),
    NEW.price_per_day,
    COALESCE(v_advertiser.company, v_advertiser.full_name, 'Annonceur'),
    COALESCE(v_email, ''),
    format('Campagne issue du brief « %s ». %s', v_brief.title, COALESCE(NEW.message, '')),
    NEW.vehicle_id,
    v_brief.advertiser_id,
    v_brief.start_date,
    v_brief.end_date,
    v_days,
    NEW.price_per_day * v_days,
    v_brief.zones,
    v_brief.creative_files
  );

  -- Mark brief fulfilled, reject other pending proposals
  UPDATE public.advertiser_briefs SET status = 'fulfilled' WHERE id = NEW.brief_id;
  UPDATE public.brief_proposals
     SET status = 'rejected'
   WHERE brief_id = NEW.brief_id AND id <> NEW.id AND status = 'pending';

  RETURN NEW;
END;
$$;
