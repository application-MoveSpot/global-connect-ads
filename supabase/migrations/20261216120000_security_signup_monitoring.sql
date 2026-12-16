-- Migration: Surveillance des inscriptions + détection comptes suspects
-- Crée admin_signup_log et enrichit handle_new_user()

-- ─── 1. Table de log des inscriptions ────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.admin_signup_log (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID        REFERENCES auth.users(id) ON DELETE CASCADE,
  email         TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  flagged       BOOLEAN     NOT NULL DEFAULT false,
  flag_reason   TEXT        DEFAULT NULL,
  reviewed      BOOLEAN     NOT NULL DEFAULT false,
  reviewed_by   UUID        DEFAULT NULL,
  reviewed_at   TIMESTAMPTZ DEFAULT NULL
);

CREATE INDEX IF NOT EXISTS admin_signup_log_created_at_idx ON public.admin_signup_log (created_at DESC);
CREATE INDEX IF NOT EXISTS admin_signup_log_flagged_idx    ON public.admin_signup_log (flagged) WHERE flagged = true;

COMMENT ON TABLE public.admin_signup_log IS 'Log de toutes les nouvelles inscriptions. Comptes suspects (email numérique, domaine jetable) sont flaggés automatiquement.';

-- RLS : lecture admin uniquement
ALTER TABLE public.admin_signup_log ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.admin_signup_log FROM anon, authenticated;
GRANT SELECT, UPDATE ON public.admin_signup_log TO authenticated;
GRANT ALL ON public.admin_signup_log TO service_role;

CREATE POLICY "admin_signup_log_admin_only" ON public.admin_signup_log
  FOR ALL TO authenticated
  USING (public.check_is_admin())
  WITH CHECK (public.check_is_admin());

-- ─── 2. Trigger handle_new_user enrichi ──────────────────────────────────────

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_email       TEXT;
  v_flagged     BOOLEAN := false;
  v_flag_reason TEXT    := NULL;
BEGIN
  -- Assigne le rôle (logique d'origine)
  IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE role = 'admin') THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin');
  ELSE
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user');
  END IF;

  v_email := LOWER(TRIM(COALESCE(NEW.email, '')));

  -- Détection 1 : suffixe purement numérique après un point dans la partie locale
  -- ex : gerardbowen.94246@gmail.com, john.123456@yahoo.fr
  IF v_email ~ '^[^@]+\.[0-9]{4,}@' THEN
    v_flagged     := true;
    v_flag_reason := 'Suffixe numérique dans l''adresse email';
  END IF;

  -- Détection 2 : domaines email jetables connus
  IF v_email ~ '@(mailinator|guerrillamail|yopmail|maildrop|throwam|trashmail|fakeinbox|dispostable|spamgourmet|sharklasers|grr\.la|spam4\.me|mytrashmail|mailnull|trbvm|mailexpire|mailnesia|tempr\.email|temp-mail|throwaway\.email|getnada|mohmal|discard\.email|spamex|safetymail|tempomail|armyspy|cuvox|dayrep|einrot|fleckens|gustr|teleworm|superrito|rhyta|sogetthis|uvox|jourrapide|mvrht|drdrb|wuuvo|yopmail)\.' THEN
    v_flagged     := true;
    v_flag_reason := COALESCE(v_flag_reason || ' + ', '') || 'Domaine email jetable';
  END IF;

  -- Log systématique
  INSERT INTO public.admin_signup_log (user_id, email, flagged, flag_reason)
  VALUES (NEW.id, v_email, v_flagged, v_flag_reason);

  RETURN NEW;
END;
$$;

-- Revoke exécution directe (c'est un trigger)
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO service_role;
