import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { supabase } from "@/integrations/supabase/client";
import { Viewer360 } from "@/components/shared/Viewer360";

type Props = { paths: string[] | null | undefined };

type SignedFile = { path: string; url: string; name: string; isImage: boolean; isVideo: boolean };

export function CreativeFiles({ paths }: Props) {
  const { t } = useTranslation();
  const [files, setFiles] = useState<SignedFile[]>([]);
  const [view360, setView360] = useState<SignedFile | null>(null);

  useEffect(() => {
    if (!paths || paths.length === 0) {
      setFiles([]);
      return;
    }
    let alive = true;
    const refresh = async () => {
      const { data } = await supabase.storage
        .from("campaign-creatives")
        .createSignedUrls(paths, 3600);
      if (!alive) return;
      const signedMap = new Map<string, string>();
      if (data) {
        for (const d of data) {
          if (d.signedUrl && d.path) signedMap.set(d.path, d.signedUrl);
        }
      }
      setFiles(
        paths
          .map((path) => {
            const name = path.split("/").pop() ?? path;
            const ext = name.split(".").pop()?.toLowerCase() ?? "";
            const signedUrl = signedMap.get(path);
            const fallbackUrl = signedUrl
              ? signedUrl
              : supabase.storage.from("campaign-creatives").getPublicUrl(path).data.publicUrl;
            return {
              path,
              url: fallbackUrl,
              name,
              isImage: ["jpg", "jpeg", "png", "webp", "gif"].includes(ext),
              isVideo: ["mp4", "mov", "webm"].includes(ext),
            };
          })
          .filter((f) => Boolean(f.url)),
      );
    };
    void refresh();
    const timer = setInterval(() => void refresh(), 55 * 60 * 1000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [paths?.join("|")]);

  if (!paths || paths.length === 0) return null;

  return (
    <div className="rounded-lg border border-border bg-secondary/30 p-3 text-xs mb-4 space-y-2">
      <div className="font-semibold text-foreground">
        {t("creative_files.header", { count: paths.length })}
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {files.map((f) => (
          <div
            key={f.path}
            className="rounded-md border border-border bg-background overflow-hidden hover:border-primary transition"
            title={f.name}
          >
            {f.isImage ? (
              <a href={f.url} target="_blank" rel="noopener noreferrer" className="block">
                <img src={f.url} alt={f.name} className="w-full h-32 object-cover" loading="lazy" />
              </a>
            ) : f.isVideo ? (
              <video
                src={f.url}
                className="w-full h-32 object-cover bg-black"
                controls
                preload="metadata"
                playsInline
                muted
              />
            ) : (
              <a
                href={f.url}
                target="_blank"
                rel="noopener noreferrer"
                className="block w-full h-32 flex items-center justify-center text-2xl"
              >
                📄
              </a>
            )}
            <div className="flex items-center justify-between gap-2 px-2 py-1">
              <span className="truncate text-[10px] text-muted-foreground">{f.name}</span>
              <div className="flex items-center gap-2 shrink-0">
                {(f.isImage || f.isVideo) && (
                  <button
                    type="button"
                    onClick={() => setView360((c) => (c?.path === f.path ? null : f))}
                    className="text-[10px] text-primary hover:underline"
                  >
                    {view360?.path === f.path
                      ? t("creative_files.btn_close_360")
                      : t("creative_files.btn_view_360")}
                  </button>
                )}
                <a
                  href={f.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[10px] text-primary hover:underline"
                >
                  {t("creative_files.btn_open")}
                </a>
              </div>
            </div>
          </div>
        ))}
      </div>
      {view360 && (
        <div className="space-y-1">
          <div className="text-[10px] text-muted-foreground">
            {t("creative_files.viewer_label", { name: view360.name })}
          </div>
          <Viewer360 src={view360.url} kind={view360.isVideo ? "video" : "image"} />
        </div>
      )}
    </div>
  );
}
