-- Fix: service_quotes insert policy must verify provider_id is a real provider.
-- Without this check, any advertiser can set provider_id to any user_id,
-- which allows spoofing installer_id on incident reports and bypassing the
-- incident photo access check in getIncidentPhotoUrl.

DROP POLICY IF EXISTS "Advertiser creates quote" ON public.service_quotes;

CREATE POLICY "Advertiser creates quote"
  ON public.service_quotes FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = advertiser_id
    AND EXISTS (
      SELECT 1 FROM public.provider_profiles
      WHERE user_id = provider_id
    )
  );
