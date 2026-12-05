import { createFileRoute } from "@tanstack/react-router";
import { Dashboard } from "@/components/matbakh/dashboard";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Matbakh | Tableau de bord" },
      {
        name: "description",
        content: "Chiffre d’affaires, commandes, ticket moyen et bénéfice du jour.",
      },
      { property: "og:title", content: "Matbakh | Tableau de bord" },
      {
        property: "og:description",
        content: "Chiffre d’affaires, commandes, ticket moyen et bénéfice du jour.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});
