-- Bucket Supabase Storage pour les photos de preuve de pose (mission-proofs)
-- Utilisé par useUploadMissionPhoto (useMissions.ts)

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'mission-proofs',
  'mission-proofs',
  false,
  10485760, -- 10 MB
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/heic']
)
ON CONFLICT (id) DO NOTHING;

-- Lecture : poseur voit ses propres fichiers, admin voit tout
CREATE POLICY "poseur lit ses mission-proofs"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'mission-proofs'
    AND (
      EXISTS (
        SELECT 1 FROM public.installation_missions im
        WHERE im.id::text = (string_to_array(name, '/'))[2]
          AND im.payee_id = (
            SELECT id FROM public.payee_profiles WHERE user_id = auth.uid() LIMIT 1
          )
      )
      OR EXISTS (
        SELECT 1 FROM public.user_roles
        WHERE user_id = auth.uid() AND role = 'admin'
      )
    )
  );

-- Upload : poseur peut uploader dans sa mission (status acceptée ou en cours)
CREATE POLICY "poseur uploade ses mission-proofs"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'mission-proofs'
    AND EXISTS (
      SELECT 1 FROM public.installation_missions im
      WHERE im.id::text = (string_to_array(name, '/'))[2]
        AND im.payee_id = (
          SELECT id FROM public.payee_profiles WHERE user_id = auth.uid() LIMIT 1
        )
        AND im.status IN ('accepted', 'in_progress')
    )
  );

-- Service role : accès complet
CREATE POLICY "service role mission-proofs"
  ON storage.objects FOR ALL
  TO service_role
  USING (bucket_id = 'mission-proofs')
  WITH CHECK (bucket_id = 'mission-proofs');
