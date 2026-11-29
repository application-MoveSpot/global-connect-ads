import { useState } from "react";
import { X, Upload, Loader2, CheckCircle2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useDeliverCreativeMission } from "@/hooks/useCreativeMissions";
import type { CreativeMission } from "@/lib/missions/types";
import { CREATIVE_SERVICE_LABELS } from "@/lib/missions/types";

const ACCEPTED_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/svg+xml",
  "application/pdf",
  "video/mp4",
  "video/webm",
  "video/quicktime",
];

const ACCEPTED_EXT = ".png,.jpg,.jpeg,.webp,.svg,.pdf,.mp4,.webm,.mov";
const MAX_FILE_SIZE = 200 * 1024 * 1024; // 200 MB

type Props = {
  mission: CreativeMission;
  onClose: () => void;
};

export function DeliverCreativeModal({ mission, onClose }: Props) {
  const [files, setFiles] = useState<File[]>([]);
  const [notes, setNotes] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string>("");
  const deliverMutation = useDeliverCreativeMission();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const selected = Array.from(e.target.files).filter((f) => {
      if (!ACCEPTED_TYPES.includes(f.type)) {
        toast.error(`Format non accepté : ${f.name}`);
        return false;
      }
      if (f.size > MAX_FILE_SIZE) {
        toast.error(`Fichier trop lourd (max 200 Mo) : ${f.name}`);
        return false;
      }
      return true;
    });
    setFiles((prev) => [...prev, ...selected].slice(0, 5));
  };

  const removeFile = (idx: number) => setFiles((prev) => prev.filter((_, i) => i !== idx));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (files.length === 0) {
      toast.error("Ajoutez au moins un fichier livrable.");
      return;
    }
    setUploading(true);
    setUploadProgress("Envoi des fichiers…");
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const uid = sessionData.session?.user.id;
      if (!uid) throw new Error("Session expirée");

      const uploadedPaths: string[] = [];
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        setUploadProgress(`Envoi ${i + 1}/${files.length} — ${f.name}`);
        const safe = f.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const path = `${uid}/creative/${mission.id}/${Date.now()}_${safe}`;
        const { error: upErr } = await supabase.storage
          .from("campaign-creatives")
          .upload(path, f, { upsert: false, contentType: f.type });
        if (upErr) throw new Error(`Upload échoué : ${f.name} — ${upErr.message}`);
        uploadedPaths.push(path);
      }

      setUploadProgress("Enregistrement de la livraison…");
      await deliverMutation.mutateAsync({
        missionId: mission.id,
        deliverableUrls: uploadedPaths,
        deliverableNotes: notes.trim() || undefined,
      });

      toast.success("Livraison envoyée ! L'annonceur va être notifié.");
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erreur lors de la livraison.");
    } finally {
      setUploading(false);
      setUploadProgress("");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-lg rounded-2xl border border-border bg-background shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-border px-6 py-4">
          <div>
            <h2 className="font-semibold text-base">Livrer ma création</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              {CREATIVE_SERVICE_LABELS[mission.service_type]} · mission{" "}
              <span className="font-mono">{mission.id.slice(0, 8)}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={uploading}
            className="rounded-full p-1.5 hover:bg-secondary transition text-muted-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* File picker */}
          <div>
            <label className="block text-sm font-medium mb-1.5">
              Fichiers livrables{" "}
              <span className="text-muted-foreground font-normal">(max 5 · 200 Mo chacun)</span>
            </label>
            <p className="text-xs text-muted-foreground mb-2">
              Formats acceptés : PNG, JPG, SVG, PDF, MP4, WebM, MOV
            </p>
            <input
              type="file"
              multiple
              accept={ACCEPTED_EXT}
              onChange={handleFileChange}
              disabled={uploading || files.length >= 5}
              className="text-sm w-full"
            />
            {files.length > 0 && (
              <ul className="mt-3 space-y-1.5">
                {files.map((f, i) => (
                  <li
                    key={i}
                    className="flex items-center justify-between gap-2 rounded-lg border border-border bg-secondary/40 px-3 py-2 text-xs"
                  >
                    <span className="truncate font-medium">{f.name}</span>
                    <span className="shrink-0 text-muted-foreground">
                      {(f.size / 1024 / 1024).toFixed(1)} Mo
                    </span>
                    <button
                      type="button"
                      onClick={() => removeFile(i)}
                      disabled={uploading}
                      className="shrink-0 text-destructive hover:text-destructive/80"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium mb-1.5">
              Note pour l'annonceur{" "}
              <span className="text-muted-foreground font-normal">(optionnel)</span>
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              maxLength={800}
              placeholder="Ex. Fichiers sources inclus, polices embarquées, 3 déclinaisons couleurs…"
              disabled={uploading}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          {/* Progress */}
          {uploading && (
            <div className="flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/5 px-4 py-3 text-sm text-primary">
              <Loader2 className="h-4 w-4 animate-spin shrink-0" />
              {uploadProgress}
            </div>
          )}

          {/* CTA */}
          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={uploading}
              className="flex-1 rounded-lg border border-border py-2.5 text-sm font-medium hover:bg-secondary disabled:opacity-50"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={uploading || files.length === 0}
              className="flex-1 flex items-center justify-center gap-2 rounded-lg bg-primary text-primary-foreground py-2.5 text-sm font-semibold hover:bg-primary/90 disabled:opacity-50 transition"
            >
              {uploading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              {uploading ? "Envoi…" : "Envoyer la livraison"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
