-- ─────────────────────────────────────────────────────────────────────────────
-- Faille critique : la policy "Public reads approved providers" exposait le
-- champ `siret` de provider_profiles à tout utilisateur authentifié.
-- Correction : retrait du droit de lecture sur `siret` pour le rôle authenticated ;
-- seul le propriétaire du profil (via "Providers read own profile") et les admins
-- (via "Admins read all providers") peuvent voir leur propre SIRET.
-- ─────────────────────────────────────────────────────────────────────────────

-- Révoquer la lecture colonne `siret` pour le rôle authenticated.
-- La policy "Public reads approved providers" (FOR SELECT) continuera d'autoriser
-- la lecture des autres colonnes d'un prestataire approuvé, mais `siret` sera
-- exclu de tout résultat retourné via l'API Supabase à ce rôle.
REVOKE SELECT (siret) ON public.provider_profiles FROM authenticated;

-- Garantir que service_role (admin) conserve l'accès complet.
GRANT SELECT ON public.provider_profiles TO service_role;
