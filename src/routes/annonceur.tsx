import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/annonceur")({
  beforeLoad: () => {
    throw redirect({ to: "/advertiser", replace: true });
  },
});
