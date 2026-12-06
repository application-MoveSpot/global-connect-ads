-- Fix security findings 2, 4, 5 (tous marqués "Obsolète" dans Lovable)
-- F2 : commercial_code_public_lookup expose full_name/phone à anon
-- F4 : admin SELECT sur campaign_requests sans AAL2
-- ============================================================

-- ── F2 : Restreindre commercial_profiles pour anon ──────────
-- La politique "commercial_code_public_lookup" permettait à anon
-- de lire TOUTES les colonnes (full_name, phone, company, city…).
-- Seul l'id et le referral_code sont nécessaires pour la validation
-- côté inscription annonceur.

DROP POLICY IF EXISTS "commercial_code_public_lookup" ON public.commercial_profiles;

-- Retirer le SELECT large d'anon sur la table entière
REVOKE SELECT ON public.commercial_profiles FROM anon;

-- Accorder uniquement les colonnes nécessaires à la validation de code
GRANT SELECT (id, referral_code, active) ON public.commercial_profiles TO anon;

-- Politique étroite : anon peut vérifier qu'un code parrainage est actif
CREATE POLICY "commercial_code_public_lookup"
  ON public.commercial_profiles FOR SELECT
  TO anon
  USING (active = true);

-- ── F4 : Exiger AAL2 pour les admins sur campaign_requests ──
-- La politique précédente vérifiait seulement has_role('admin')
-- sans valider que l'admin a complété le MFA (AAL2).
-- Un admin connecté en AAL1 pouvait lire toutes les demandes.

DROP POLICY IF EXISTS "Admins can view campaign requests" ON public.campaign_requests;
CREATE POLICY "Admins can view campaign requests"
  ON public.campaign_requests FOR SELECT TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin')
    AND (auth.jwt() ->> 'aal') = 'aal2'
  );

DROP POLICY IF EXISTS "Admins can update campaign requests" ON public.campaign_requests;
CREATE POLICY "Admins can update campaign requests"
  ON public.campaign_requests FOR UPDATE TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin')
    AND (auth.jwt() ->> 'aal') = 'aal2'
  );
