import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  POSE_IMPOSSIBLE_BUCKET,
  POSE_PHOTO_URL_TTL_SECONDS,
  isSafeStoragePath,
} from "./installation-photo-paths";

/** Liens temporaires (2 h) vers les photos « pose impossible », réservés aux administrateurs. */
export const adminSignPoseImpossiblePhotos = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ paths: z.array(z.string().max(500)).max(50) }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Accès réservé aux administrateurs");

    const paths = data.paths.filter(isSafeStoragePath);
    if (paths.length === 0) return { urls: {} as Record<string, string> };

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: signed } = await supabaseAdmin.storage
      .from(POSE_IMPOSSIBLE_BUCKET)
      .createSignedUrls(paths, POSE_PHOTO_URL_TTL_SECONDS);

    const urls: Record<string, string> = {};
    for (const s of signed ?? []) {
      if (s.path && s.signedUrl) urls[s.path] = s.signedUrl;
    }
    return { urls };
  });
