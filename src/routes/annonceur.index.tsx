import { createFileRoute } from "@tanstack/react-router";
import { legacyIndexRedirect } from "@/lib/legacy-redirect";

export const Route = createFileRoute("/annonceur/")({
  beforeLoad: legacyIndexRedirect("/advertiser"),
});
