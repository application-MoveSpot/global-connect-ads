import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/proprietaire")({
  beforeLoad: () => {
    throw redirect({ to: "/owner", replace: true });
  },
});
