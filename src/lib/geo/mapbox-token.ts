type Env = Record<string, string | undefined>;

export function resolveMapboxToken(env: Env): string {
  return env.MAPBOX_PUBLIC_TOKEN_RESTRICTED?.trim() || env.MAPBOX_PUBLIC_TOKEN?.trim() || "";
}
