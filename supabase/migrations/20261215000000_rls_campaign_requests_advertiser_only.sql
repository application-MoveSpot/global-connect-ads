-- Migration : restreindre l'INSERT sur campaign_requests aux annonceurs enregistrés.
-- Contexte : Lovable critique "Any signed-in user can publish ads on approved vehicles".
-- Sans cette politique, tout utilisateur authentifié peut appeler l'API Supabase directement
-- et insérer une campaign_request même sans profil annonceur.
-- La server function createCampaignRequest vérifie déjà le profil côté serveur,
-- mais une politique RLS garantit la contrainte même en cas d'appel direct à l'API.

-- ── Politique INSERT ──────────────────────────────────────────────────────────
-- Remplace toute politique INSERT existante moins restrictive.
DROP POLICY IF EXISTS "users_insert_own_campaigns" ON public.campaign_requests;
DROP POLICY IF EXISTS "authenticated_insert_campaigns" ON public.campaign_requests;
DROP POLICY IF EXISTS "anyone_can_create_campaign_request" ON public.campaign_requests;

CREATE POLICY "advertisers_insert_campaigns"
  ON public.campaign_requests
  FOR INSERT
  TO authenticated
  WITH CHECK (
    -- L'enregistrement doit appartenir à l'utilisateur courant
    user_id = auth.uid()
    AND
    -- L'utilisateur doit avoir un profil annonceur confirmé
    EXISTS (
      SELECT 1 FROM public.advertiser_profiles
      WHERE user_id = auth.uid()
    )
  );

-- ── Remarque ──────────────────────────────────────────────────────────────────
-- Les politiques SELECT / UPDATE / DELETE sur campaign_requests sont gérées
-- par les migrations précédentes et ne sont pas modifiées ici.
