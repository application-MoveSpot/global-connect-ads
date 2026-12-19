-- Sécurité : les colonnes privées de `vehicles` ne doivent plus être lisibles par tout utilisateur connecté.
--
-- Constat (production, 19/12/2026) : la règle « Anyone can view approved vehicles » (rôle public)
-- laisse tout utilisateur CONNECTÉ lire les véhicules approuvés d'AUTRUI, et le rôle `authenticated`
-- a le droit SELECT sur toute la table. Il pouvait donc lire pour ces véhicules : admin_notes (notes
-- internes des administrateurs), license_plate (donnée personnelle), les documents et dates
-- d'assurance, ai_verification. L'accès anonyme était déjà limité aux colonnes publiques.
--
-- Pourquoi les migrations 20261203220000 et 20261215170000 n'ont pas suffi : elles font
-- `REVOKE SELECT (colonne) ... FROM authenticated`. En PostgreSQL, retirer le droit d'UNE colonne n'a
-- AUCUN effet tant que le rôle a le droit SELECT sur TOUTE la table. Il faut retirer le droit de table,
-- puis redonner uniquement les colonnes non sensibles. C'est ce que fait ce fichier.
--
-- Colonnes qui restent lisibles par `authenticated` : les colonnes publiques de `anon`, plus
-- `driver_id` (identifiant sans donnée d'identité, lu par le suivi chauffeur) et
-- `auto_insurance_verified` (booléen). Toute NOUVELLE colonne de `vehicles` est illisible par
-- `authenticated` tant qu'elle n'est pas ajoutée au GRANT ci-dessous : c'est voulu (sûr par défaut).
--
-- Colonnes retirées : admin_notes, ai_verification, auto_insurance_doc_url, auto_insurance_expires_at,
-- auto_insurance_verified_at, auto_insurance_verified_by, license_plate.
--
-- Le propriétaire d'un véhicule et les administrateurs lisent ces colonnes via la fonction
-- get_vehicles_private() ci-dessous. Les écritures (INSERT / UPDATE) ne changent pas : seuls les droits
-- de LECTURE sont retirés. Conséquence pour le code client : pas de select("*") ni de `vehicles(*)`,
-- et pas de `.insert(...).select()` qui renverrait une colonne retirée.
--
-- Rollback : voir la fin du fichier.

-- 1. Retirer la lecture de toute la table, puis redonner les seules colonnes non sensibles ----------
REVOKE SELECT ON public.vehicles FROM authenticated;

GRANT SELECT (
  id,
  owner_id,
  driver_id,
  type,
  condition,
  name,
  description,
  format_publicitaire,
  surface_m2,
  km_per_day,
  zones,
  covering_zone,
  price_per_day,
  photos,
  status,
  brand,
  model,
  color,
  created_at,
  updated_at,
  auto_insurance_verified
) ON public.vehicles TO authenticated;

-- 2. Accès aux colonnes privées : propriétaire du véhicule ou administrateur uniquement ---------------
CREATE OR REPLACE FUNCTION public.get_vehicles_private(p_vehicle_ids uuid[] DEFAULT NULL)
RETURNS TABLE (
  id uuid,
  license_plate text,
  admin_notes text,
  ai_verification jsonb,
  auto_insurance_doc_url text,
  auto_insurance_expires_at timestamptz,
  auto_insurance_verified_at timestamptz,
  auto_insurance_verified_by uuid
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT v.id,
         v.license_plate,
         v.admin_notes,
         v.ai_verification,
         v.auto_insurance_doc_url,
         v.auto_insurance_expires_at,
         v.auto_insurance_verified_at,
         v.auto_insurance_verified_by
  FROM   public.vehicles v
  WHERE  (p_vehicle_ids IS NULL OR v.id = ANY (p_vehicle_ids))
    AND  (
           public.has_role(auth.uid(), 'admin'::public.app_role)
           OR v.owner_id IN (SELECT op.id FROM public.owner_profiles op WHERE op.user_id = auth.uid())
         );
$$;

REVOKE ALL ON FUNCTION public.get_vehicles_private(uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_vehicles_private(uuid[]) TO authenticated, service_role;

COMMENT ON FUNCTION public.get_vehicles_private(uuid[]) IS
  'Colonnes privées de vehicles (plaque, notes admin, assurance, vérification IA) : renvoyées '
  'uniquement pour les véhicules du propriétaire appelant, ou pour tous si l''appelant est administrateur.';

-- Vérification après application (attendu : aucune ligne n'a authenticated=true pour les 7 colonnes privées) :
--   select c, has_column_privilege('authenticated','public.vehicles',c,'SELECT') as authenticated,
--             has_column_privilege('anon','public.vehicles',c,'SELECT') as anon
--     from unnest(array['admin_notes','ai_verification','auto_insurance_doc_url','auto_insurance_expires_at',
--                       'auto_insurance_verified_at','auto_insurance_verified_by','license_plate']) c;

-- Rollback (revient à l'état vulnérable : à ne jouer qu'en cas de blocage) :
--   GRANT SELECT ON public.vehicles TO authenticated;
--   DROP FUNCTION IF EXISTS public.get_vehicles_private(uuid[]);
