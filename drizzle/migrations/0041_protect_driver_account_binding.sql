CREATE OR REPLACE FUNCTION public.protect_driver_account_binding()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO public
AS $function$
BEGIN
  -- Invoker privileges, not session_user: SET ROLE authenticated must not bypass this guard.
  IF current_user IN ('postgres', 'supabase_admin', 'service_role')
     OR public.has_role(auth.uid(), 'admin') THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.user_id IS NOT NULL THEN
      RAISE EXCEPTION 'Driver account binding is reserved to authorized administrators.' USING ERRCODE = '42501';
    END IF;
  ELSIF NEW.user_id IS DISTINCT FROM OLD.user_id THEN
    RAISE EXCEPTION 'Driver account binding is reserved to authorized administrators.' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$function$;
REVOKE ALL ON FUNCTION public.protect_driver_account_binding() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS drivers_a_protect_account_binding ON public.drivers;
CREATE TRIGGER drivers_a_protect_account_binding
  BEFORE INSERT OR UPDATE ON public.drivers
  FOR EACH ROW EXECUTE FUNCTION public.protect_driver_account_binding();
COMMENT ON FUNCTION public.protect_driver_account_binding() IS 'Prevents owner-controlled driver records from granting driver identity through INSERT or UPDATE; trusted server operations and authorized administrators retain account binding.';