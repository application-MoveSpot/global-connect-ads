-- Supprime la policy INSERT trop permissive sur campaign_requests.
-- La policy "Authenticated users can insert own requests" permettait à tout
-- utilisateur authentifié d'insérer une demande de campagne, même sans profil
-- annonceur. La policy "advertisers_insert_campaigns" (qui exige un profil
-- annonceur) est suffisante et reste en place.

DROP POLICY IF EXISTS "Authenticated users can insert own requests" ON public.campaign_requests;
