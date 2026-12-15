-- beta_whitelist avait RLS désactivé : tout utilisateur authentifié
-- pouvait lire/écrire directement via le client Supabase.
ALTER TABLE public.beta_whitelist ENABLE ROW LEVEL SECURITY;

-- Lecture admin uniquement
CREATE POLICY "admin_select_beta_whitelist"
  ON public.beta_whitelist
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- Écriture admin uniquement (INSERT/UPDATE/DELETE)
CREATE POLICY "admin_write_beta_whitelist"
  ON public.beta_whitelist
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
