-- Security: restrict license_plate column access and lock service_quotes after acceptance
-- ============================================================================

-- ── 1. vehicles.license_plate : column-level security ──────────────────────
-- The "Anyone can view approved vehicles" RLS policy (status = 'approved') was
-- exposing license plates to ALL authenticated and anon users. We revoke the
-- column from these roles and expose it only via a SECURITY DEFINER function
-- that checks ownership / admin role before returning the plate.

REVOKE SELECT (license_plate) ON public.vehicles FROM anon, authenticated;

-- Function: returns the license plate of a vehicle only to its owner or an admin.
-- Runs as postgres (bypasses column-level revoke) but enforces its own auth check.
CREATE OR REPLACE FUNCTION public.get_vehicle_license_plate(p_vehicle_id uuid)
RETURNS text
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT v.license_plate
  FROM   public.vehicles v
  WHERE  v.id = p_vehicle_id
    AND  (
           -- Vehicle belongs to the calling user's owner profile
           v.owner_id IN (
             SELECT op.id
             FROM   public.owner_profiles op
             WHERE  op.user_id = auth.uid()
           )
           -- Or caller is an admin
           OR public.has_role(auth.uid(), 'admin'::public.app_role)
         )
  LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.get_vehicle_license_plate(uuid) TO authenticated;

COMMENT ON FUNCTION public.get_vehicle_license_plate IS
  'Returns the license plate of a vehicle only to its owner or an admin. '
  'Direct SELECT on vehicles.license_plate is revoked for anon/authenticated.';


-- ── 2. service_quotes : prevent advertiser from erasing an accepted quote ──
-- The existing "Advertiser updates own quote" policy had no status guard.
-- An advertiser could overwrite a provider-accepted quote (status = accepted).
-- New policy: advertiser may only UPDATE rows still in pending or quoted status.

DROP POLICY IF EXISTS "Advertiser updates own quote" ON public.service_quotes;

CREATE POLICY "Advertiser updates own quote" ON public.service_quotes
  FOR UPDATE
  USING (
    auth.uid() = advertiser_id
    AND status IN ('pending', 'quoted')   -- cannot touch accepted / rejected / cancelled
  )
  WITH CHECK (auth.uid() = advertiser_id);
