import { createFileRoute } from "@tanstack/react-router";
import { SignupPage } from "@/components/matbakh/auth";

export const Route = createFileRoute("/signup")({
  head: () => ({ meta: [{ title: "Matbakh | Sign up" }] }),
  component: SignupPage,
});
