import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { adminSignPoseImpossiblePhotos } from "@/lib/providers/pose-impossible-photos.functions";
import { isHttpUrl } from "@/lib/providers/installation-photo-paths";

/**
 * Photos « pose impossible » côté administration. La base ne garde que le chemin
 * du fichier : le lien temporaire est recréé à chaque affichage. Les anciennes
 * entrées déjà enregistrées sous forme de lien sont affichées telles quelles.
 */
export function PoseImpossiblePhotos({
  photos,
  className = "flex flex-wrap gap-2",
  thumbClassName = "w-24 h-24 object-cover rounded-lg border border-border hover:opacity-80",
}: {
  photos: string[];
  className?: string;
  thumbClassName?: string;
}) {
  const sign = useServerFn(adminSignPoseImpossiblePhotos);
  const [signed, setSigned] = useState<Record<string, string>>({});
  const key = photos.join("|");

  useEffect(() => {
    const paths = photos.filter((p) => !isHttpUrl(p));
    if (paths.length === 0) return;
    let cancelled = false;
    sign({ data: { paths } })
      .then((r: { urls: Record<string, string> }) => {
        if (!cancelled) setSigned(r.urls);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, sign]);

  const urls = photos
    .map((p) => (isHttpUrl(p) ? p : signed[p]))
    .filter((u): u is string => Boolean(u));
  if (urls.length === 0) return null;

  return (
    <div className={className}>
      {urls.map((url, i) => (
        <a key={url} href={url} target="_blank" rel="noopener noreferrer">
          <img
            src={url}
            alt={`Photo ${i + 1}`}
            className={thumbClassName}
            loading="lazy"
            decoding="async"
          />
        </a>
      ))}
    </div>
  );
}
