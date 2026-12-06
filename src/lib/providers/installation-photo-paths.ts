/** Durée maximale d'un lien signé vers une photo de pose : 2 heures. */
export const POSE_PHOTO_URL_TTL_SECONDS = 60 * 60 * 2;

export const POSE_IMPOSSIBLE_BUCKET = "pose-impossible";

export const impossiblePhotoFolder = (campaignRequestId: string) =>
  `impossible/${campaignRequestId}/`;

export const installationPhotoFolder = (userId: string, campaignRequestId: string) =>
  `${userId}/installations/${campaignRequestId}/`;

export const deposePhotoFolder = (userId: string, campaignRequestId: string) =>
  `${userId}/depositions/${campaignRequestId}/`;

const SAFE_PATH = /^[a-zA-Z0-9_-]+(\/[a-zA-Z0-9_.-]+)+$/;

/** Un chemin de stockage sûr : jamais une URL, jamais de remontée de dossier. */
export function isSafeStoragePath(path: string): boolean {
  return path.length <= 500 && !path.includes("..") && SAFE_PATH.test(path);
}

/** Vrai seulement si `path` est un fichier situé dans `folder`. */
export function isPathInFolder(path: string, folder: string): boolean {
  if (path.length > 500 || path.includes("..") || path.includes("\\") || path.includes("://")) {
    return false;
  }
  return path.startsWith(folder) && path.length > folder.length;
}

export const isHttpUrl = (value: string) => /^https?:\/\//i.test(value);
