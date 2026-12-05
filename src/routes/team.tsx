import { createFileRoute, redirect } from "@tanstack/react-router";

// Typed-in alias for the team page. Sellers are then sent on to the till.
export const Route = createFileRoute("/team")({
  beforeLoad: () => {
    throw redirect({ to: "/staff", replace: true });
  },
});
