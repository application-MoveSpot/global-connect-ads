-- Fix warnings : AAL2 pour les accès admin vehicle_positions + missions + dispatch
-- ============================================================

-- ── vehicle_positions ────────────────────────────────────────
DROP POLICY IF EXISTS "Admins can view all positions" ON public.vehicle_positions;
CREATE POLICY "Admins can view all positions"
  ON public.vehicle_positions FOR SELECT TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin')
    AND (auth.jwt() ->> 'aal') = 'aal2'
  );

DROP POLICY IF EXISTS "Admins can manage all positions" ON public.vehicle_positions;
CREATE POLICY "Admins can manage all positions"
  ON public.vehicle_positions FOR ALL TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin')
    AND (auth.jwt() ->> 'aal') = 'aal2'
  )
  WITH CHECK (
    public.has_role(auth.uid(), 'admin')
    AND (auth.jwt() ->> 'aal') = 'aal2'
  );

-- ── installation_missions ─────────────────────────────────────
DROP POLICY IF EXISTS "admin lit toutes les missions" ON public.installation_missions;
CREATE POLICY "admin lit toutes les missions"
  ON public.installation_missions FOR SELECT TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin')
    AND (auth.jwt() ->> 'aal') = 'aal2'
  );

-- ── mission_dispatch_log ──────────────────────────────────────
DROP POLICY IF EXISTS "admin lit tout dispatch log" ON public.mission_dispatch_log;
CREATE POLICY "admin lit tout dispatch log"
  ON public.mission_dispatch_log FOR SELECT TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin')
    AND (auth.jwt() ->> 'aal') = 'aal2'
  );
