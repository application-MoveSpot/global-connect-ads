import { createServerFn } from "@tanstack/react-start";
import { resolveMapboxToken } from "./mapbox-token";

export const getMapboxToken = createServerFn({ method: "GET" }).handler(async () => {
  return { token: resolveMapboxToken(process.env) };
});
