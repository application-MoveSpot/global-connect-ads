import { createFileRoute } from "@tanstack/react-router";
import { legacySplatRedirect } from "@/lib/legacy-redirect";

export const Route = createFileRoute("/prestataire/$")({
  beforeLoad: legacySplatRedirect("/provider"),
});
