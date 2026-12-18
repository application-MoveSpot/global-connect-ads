import { createFileRoute } from "@tanstack/react-router";
import { legacySplatRedirect } from "@/lib/legacy-redirect";

export const Route = createFileRoute("/chauffeur/$")({
  beforeLoad: legacySplatRedirect("/driver"),
});
