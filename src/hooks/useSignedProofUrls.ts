import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { POSE_PHOTO_URL_TTL_SECONDS } from "@/lib/providers/installation-photo-paths";

type ProofRef = { id: string; storage_path?: string | null; storage_url?: string | null };

/**
 * Liens temporaires (2 h au plus) vers les preuves de pose, recréés à chaque
 * affichage à partir du chemin du fichier. Les anciennes preuves qui n'ont
 * qu'un lien enregistré gardent ce lien.
 */
export function useSignedProofUrls(
  proofs: ProofRef[] | null | undefined,
  bucket = "installation-validations",
): Record<string, string> {
  const [urls, setUrls] = useState<Record<string, string>>({});
  const key = (proofs ?? []).map((p) => `${p.id}:${p.storage_path ?? ""}`).join("|");

  useEffect(() => {
    const list = proofs ?? [];
    if (list.length === 0) {
      setUrls({});
      return;
    }
    let cancelled = false;
    void Promise.all(
      list.map(async (p) => {
        if (!p.storage_path) return [p.id, p.storage_url ?? ""] as const;
        const { data } = await supabase.storage
          .from(bucket)
          .createSignedUrl(p.storage_path, POSE_PHOTO_URL_TTL_SECONDS);
        return [p.id, data?.signedUrl ?? p.storage_url ?? ""] as const;
      }),
    ).then((entries) => {
      if (!cancelled) setUrls(Object.fromEntries(entries));
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, bucket]);

  return urls;
}
