-- Faille : retry_bank_transfer() est GRANTED à tous les utilisateurs authentifiés
-- sans vérification du rôle admin. N'importe quel utilisateur connecté pouvait
-- relancer des payout jobs échoués.
-- Fix : ajout d'un check is_admin() SECURITY DEFINER au début de la fonction.

CREATE OR REPLACE FUNCTION public.retry_bank_transfer(request_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Réservé aux administrateurs uniquement
    IF NOT check_is_admin() THEN
        RAISE EXCEPTION 'Accès réservé aux administrateurs';
    END IF;

    UPDATE public.bank_transfer_requests
    SET status         = 'pending',
        failure_reason = NULL,
        updated_at     = NOW()
    WHERE id = request_id
      AND status = 'failed';

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Ligne % introuvable ou statut différent de failed', request_id;
    END IF;

    -- Déclencher immédiatement l'Edge Function via pg_net
    PERFORM public.trigger_bank_transfers_processing();

    RETURN jsonb_build_object('success', true, 'retried_id', request_id);
END;
$$;

-- Le GRANT reste pour les authenticated (l'admin client l'appelle via supabase.rpc)
-- mais la fonction vérifie elle-même le rôle admin avant d'agir
GRANT EXECUTE ON FUNCTION public.retry_bank_transfer(uuid) TO authenticated;
