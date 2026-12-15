-- Faille : la policy "Public reads approved providers" sur provider_profiles
-- exposait TOUTES les colonnes (siret, email, phone, kbis_url, rib_url,
-- stripe_connect_id, stripe_customer_id, admin_notes…) à tous les utilisateurs
-- authentifiés ET anonymes.
-- Fix : suppression de cette policy. L'accès public aux données prestataires passe
-- désormais exclusivement par la vue `public_provider_profiles` qui ne retourne
-- que les champs non-sensibles (company, full_name, description, services, etc.)

DROP POLICY IF EXISTS "Public reads approved providers" ON public.provider_profiles;
