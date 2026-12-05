import { createFileRoute, redirect } from "@tanstack/react-router";

// Typed-in alias for the owner dashboard. Sellers are then sent on to the till.
export const Route = createFileRoute("/dashboard")({
  beforeLoad: () => {
    throw redirect({ to: "/", replace: true });
  },
});
