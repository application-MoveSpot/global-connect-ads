-- Protège payment_status = 'paid' contre les modifications directes par les utilisateurs.
-- Seul service_role (backend / webhooks Stripe) peut marquer une campagne comme payée.
-- Les utilisateurs authentifiés (annonceurs, propriétaires) passent toujours par
-- settle_campaign_from_wallet (service_role) — ils ne doivent jamais écrire 'paid' directement.
--
-- auth.uid() retourne NULL pour les appels service_role ; pour tout autre rôle (authenticated,
-- anon) il retourne l'UUID de l'utilisateur. On bloque donc les transitions vers 'paid'
-- lorsque auth.uid() n'est pas NULL.

CREATE OR REPLACE FUNCTION public.protect_payment_status_fraud()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.payment_status = 'paid'
     AND (OLD.payment_status IS DISTINCT FROM 'paid')
     AND auth.uid() IS NOT NULL
  THEN
    RAISE EXCEPTION
      'Unauthorized: payment_status can only be set to ''paid'' by the payment system (service_role). '
      'Use the wallet payment flow instead.'
      USING ERRCODE = '42501'; -- insufficient_privilege
  END IF;
  RETURN NEW;
END;
$$;

-- Le trigger s'applique sur chaque UPDATE de ligne (BEFORE pour bloquer tôt).
DROP TRIGGER IF EXISTS enforce_payment_status_protection ON public.campaign_requests;
CREATE TRIGGER enforce_payment_status_protection
  BEFORE UPDATE ON public.campaign_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_payment_status_fraud();

-- Révoque l'exécution aux rôles non-service (fonction à usage interne uniquement).
REVOKE ALL ON FUNCTION public.protect_payment_status_fraud() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.protect_payment_status_fraud() TO service_role;
