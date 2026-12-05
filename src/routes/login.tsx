import { createFileRoute } from "@tanstack/react-router";
import { LoginPage } from "@/components/matbakh/auth";

export const Route = createFileRoute("/login")({
  head: () => ({ meta: [{ title: "Matbakh | Log in" }] }),
  component: LoginPage,
});
