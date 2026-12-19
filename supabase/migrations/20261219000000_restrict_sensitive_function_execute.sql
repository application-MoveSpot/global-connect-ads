-- Correctif de sécurité ciblé (production) : restreindre l'exécution de deux fonctions
-- SECURITY DEFINER qui étaient appelables par tout utilisateur connecté.
--
-- Constat (production, 19/12/2026) : `credit_advertiser_referral` et
-- `process_expired_campaigns_payouts` avaient EXECUTE accordé à PUBLIC (donc à anon et à
-- authenticated) et aucun contrôle d'accès interne.
--
-- 1. credit_advertiser_referral(uuid)
--    Crédite la prime de parrainage d'un parrain. Un parrain et son filleul pouvaient la
--    déclencher sans que le filleul ait payé. Seul le serveur l'appelle (supabaseAdmin dans
--    src/lib/admin.functions.ts, rôle service_role) : on retire donc l'accès aux utilisateurs.
--
-- 2. process_expired_campaigns_payouts()
--    Génère les demandes de virement des campagnes terminées. Déjà protégée contre le double
--    traitement (payout_status), mais n'importe qui pouvait la lancer. Le panneau d'administration
--    l'appelle depuis le navigateur (src/components/admin/AdminCronJobPanel.tsx) : elle reste donc
--    exécutable par `authenticated`, avec un contrôle administrateur interne. Les appels sans
--    utilisateur (auth.uid() NULL : service_role, tâche planifiée) restent autorisés ; l'accès
--    anonyme est retiré par REVOKE.
--
-- Rollback : voir la fin du fichier.

-- 1 ---------------------------------------------------------------------------------------------
REVOKE EXECUTE ON FUNCTION public.credit_advertiser_referral(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.credit_advertiser_referral(uuid) TO service_role;

-- 2 ---------------------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.process_expired_campaigns_payouts()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_req RECORD;
    v_vehicle RECORD;
    v_total_processed INT := 0;
    v_total_transfers INT := 0;
BEGIN
    -- Un utilisateur connecté non administrateur n'a pas à lancer les reversements.
    IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
        RAISE EXCEPTION 'Accès réservé aux administrateurs' USING ERRCODE = '42501';
    END IF;

    -- Find active paid campaign_requests past their end date, not yet paid out
    FOR v_req IN
        SELECT cr.id, cr.owner_amount_cents, cr.vehicle_id, cr.user_id
        FROM public.campaign_requests cr
        WHERE cr.status = 'active'
          AND cr.end_date < CURRENT_DATE
          AND cr.payout_status NOT IN ('done', 'processing')
          AND cr.payment_status = 'paid'
        FOR UPDATE
    LOOP
        -- Get vehicle owner and stripe account
        SELECT owner_id, stripe_account_id
        INTO v_vehicle
        FROM public.vehicles
        WHERE id = v_req.vehicle_id;

        IF FOUND AND v_vehicle.owner_id IS NOT NULL THEN
            -- Create bank transfer request for owner
            INSERT INTO public.bank_transfer_requests (
                user_id,
                amount_cents,
                currency,
                reference,
                status,
                campaign_request_id,
                stripe_account_id,
                kind,
                created_at,
                updated_at
            ) VALUES (
                v_vehicle.owner_id,
                COALESCE(v_req.owner_amount_cents, 0),
                'eur',
                'Rémunération MoveSpot — Campagne #' || v_req.id,
                'pending',
                v_req.id,
                v_vehicle.stripe_account_id,
                'owner_payout',
                NOW(),
                NOW()
            );
            v_total_transfers := v_total_transfers + 1;
        END IF;

        -- Mark campaign as completed and payout as processing
        UPDATE public.campaign_requests
        SET status        = 'completed',
            payout_status = 'processing',
            updated_at    = NOW()
        WHERE id = v_req.id;

        v_total_processed := v_total_processed + 1;
    END LOOP;

    RETURN jsonb_build_object(
        'success',                   true,
        'processed_campaigns_count', v_total_processed,
        'generated_transfers_count', v_total_transfers
    );
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.process_expired_campaigns_payouts() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.process_expired_campaigns_payouts() TO authenticated, service_role;

-- Vérification après application (doit renvoyer 2 lignes avec la colonne exec_pour attendue) :
--   select p.proname,
--          (select string_agg(distinct case when a.grantee=0 then 'PUBLIC' else a.grantee::regrole::text end, ',')
--             from aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
--            where a.privilege_type='EXECUTE') as exec_pour
--     from pg_proc p
--    where p.pronamespace='public'::regnamespace
--      and p.proname in ('credit_advertiser_referral','process_expired_campaigns_payouts');
--   attendu : credit_advertiser_referral -> postgres,service_role ;
--             process_expired_campaigns_payouts -> authenticated,postgres,service_role

-- Rollback (ne le jouer que pour revenir à l'état précédent, qui est vulnérable) :
--   GRANT EXECUTE ON FUNCTION public.credit_advertiser_referral(uuid) TO PUBLIC;
--   GRANT EXECUTE ON FUNCTION public.process_expired_campaigns_payouts() TO PUBLIC;
--   puis recréer process_expired_campaigns_payouts() sans le bloc IF du début.
