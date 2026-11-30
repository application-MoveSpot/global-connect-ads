-- Colonne emplacement_support manquante sur installation_missions
-- (déjà présente sur advertiser_briefs et campaign_requests)

ALTER TABLE public.advertiser_briefs
  ADD COLUMN IF NOT EXISTS emplacement_support text;

ALTER TABLE public.campaign_requests
  ADD COLUMN IF NOT EXISTS emplacement_support text;

ALTER TABLE public.installation_missions
  ADD COLUMN IF NOT EXISTS emplacement_support text;

COMMENT ON COLUMN public.installation_missions.emplacement_support IS 'Type d''emplacement du support publicitaire (pare-chocs, portières, pavillon, etc.)';
