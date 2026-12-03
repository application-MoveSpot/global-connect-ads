-- Migration: fix_ai_brief_ownership_in_quotes
-- Fixes: "Any signed-in user can read another person's AI brief"
--
-- Attack vector:
--   1. Attacker (advertiser A) inserts a service_quote with ai_brief_id = UUID of victim's brief.
--      The INSERT policy only checks advertiser_id = auth.uid(), not ai_brief_id ownership.
--   2. Attacker (as provider B) reads ai_brief_data via the
--      "Providers can read briefs linked to their quotes" policy, which passes because
--      a service_quote now links provider B to the victim's brief UUID.
--
-- Fix: strengthen the service_quotes INSERT policy to verify that the
-- ai_brief_id, when provided, belongs to the authenticated user.

DROP POLICY IF EXISTS "Advertiser creates quote" ON public.service_quotes;

CREATE POLICY "Advertiser creates quote"
  ON public.service_quotes
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = advertiser_id
    AND (
      ai_brief_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.ai_brief_data
        WHERE id = ai_brief_id
          AND user_id = auth.uid()
      )
    )
  );
