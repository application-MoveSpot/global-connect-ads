-- =============================================================================
-- Sécurité Round 3 : MFA sur policies admin + guard payout jobs
-- =============================================================================

-- ── 1. retry_failed_cron_jobs() — ajouter vérification admin ─────────────────
-- La fonction était SECURITY DEFINER sans vérification : n'importe quel
-- utilisateur authentifié pouvait déclencher des relances de payout.
CREATE OR REPLACE FUNCTION public.retry_failed_cron_jobs()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_failed   RECORD;
  v_result   JSONB;
  v_retried  INT := 0;
BEGIN
  -- Réservé aux administrateurs uniquement
  IF NOT public.check_is_admin() THEN
    RAISE EXCEPTION 'Accès réservé aux administrateurs' USING ERRCODE = '42501';
  END IF;

  FOR v_failed IN
    SELECT id, job_name, retry_count, max_retries
    FROM public.admin_cron_logs
    WHERE status = 'failed'
      AND retry_count < max_retries
      AND executed_at > NOW() - INTERVAL '24 hours'
    ORDER BY executed_at ASC
    FOR UPDATE SKIP LOCKED
  LOOP
    UPDATE public.admin_cron_logs
    SET status = 'retrying'
    WHERE id = v_failed.id;

    IF v_failed.job_name = 'expire-campaigns-nightly' THEN
      SELECT public.process_expired_campaigns_payouts() INTO v_result;
    ELSE
      UPDATE public.admin_cron_logs SET status = 'failed' WHERE id = v_failed.id;
      CONTINUE;
    END IF;

    INSERT INTO public.admin_cron_logs (
      job_name, result, retry_count, max_retries, parent_log_id
    ) VALUES (
      v_failed.job_name,
      v_result,
      v_failed.retry_count + 1,
      v_failed.max_retries,
      v_failed.id
    );

    v_retried := v_retried + 1;
  END LOOP;

  RETURN jsonb_build_object('success', true, 'retried', v_retried);
END;
$$;

-- ── 2. refund_requests — policies admin avec MFA requis ──────────────────────
DROP POLICY IF EXISTS "admin_read_refund_requests" ON public.refund_requests;
CREATE POLICY "admin_read_refund_requests" ON public.refund_requests
  FOR SELECT
  USING (
    public.has_role(auth.uid(), 'admin'::app_role)
    AND (auth.jwt() ->> 'aal') = 'aal2'
  );

DROP POLICY IF EXISTS "admin_update_refund_requests" ON public.refund_requests;
CREATE POLICY "admin_update_refund_requests" ON public.refund_requests
  FOR UPDATE
  USING (
    public.has_role(auth.uid(), 'admin'::app_role)
    AND (auth.jwt() ->> 'aal') = 'aal2'
  );

-- ── 3. bank_transfer_requests — policies admin avec MFA requis ───────────────
DROP POLICY IF EXISTS "admin_select" ON public.bank_transfer_requests;
CREATE POLICY "admin_select" ON public.bank_transfer_requests
  FOR SELECT TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin'::app_role)
    AND (auth.jwt() ->> 'aal') = 'aal2'
  );

DROP POLICY IF EXISTS "admin_update" ON public.bank_transfer_requests;
CREATE POLICY "admin_update" ON public.bank_transfer_requests
  FOR UPDATE TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin'::app_role)
    AND (auth.jwt() ->> 'aal') = 'aal2'
  );
