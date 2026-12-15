-- Faille : admin_write_beta_whitelist n'exigeait pas le niveau MFA aal2.
-- Toute action d'écriture sur beta_whitelist requiert désormais aal2 en plus du rôle admin.

DROP POLICY IF EXISTS "admin_write_beta_whitelist" ON public.beta_whitelist;

CREATE POLICY "admin_mfa_write_beta_whitelist" ON public.beta_whitelist
    FOR ALL
    USING (
        has_role(auth.uid(), 'admin'::app_role)
        AND (auth.jwt() ->> 'aal') = 'aal2'
    )
    WITH CHECK (
        has_role(auth.uid(), 'admin'::app_role)
        AND (auth.jwt() ->> 'aal') = 'aal2'
    );
