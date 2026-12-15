DROP POLICY IF EXISTS "admin_write_beta_whitelist" ON public.beta_whitelist;
DROP POLICY IF EXISTS "admin_mfa_write_beta_whitelist" ON public.beta_whitelist;
DROP POLICY IF EXISTS "Admin can manage beta whitelist" ON public.beta_whitelist;
CREATE POLICY "admin_mfa_write_beta_whitelist" ON public.beta_whitelist FOR ALL TO authenticated
USING (public.has_role((select auth.uid()), 'admin'::public.app_role) AND coalesce((select auth.jwt())->>'aal', '') = 'aal2')
WITH CHECK (public.has_role((select auth.uid()), 'admin'::public.app_role) AND coalesce((select auth.jwt())->>'aal', '') = 'aal2');