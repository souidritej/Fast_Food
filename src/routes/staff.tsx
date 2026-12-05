import { createFileRoute } from "@tanstack/react-router";
import { StaffPage } from "@/components/matbakh/pages";

export const Route = createFileRoute("/staff")({
  head: () => ({
    meta: [
      { title: "Matbakh | Équipe" },
      { name: "description", content: "Les serveurs du restaurant et leur accès." },
      { property: "og:title", content: "Matbakh | Équipe" },
      { property: "og:description", content: "Les serveurs du restaurant et leur accès." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: StaffPage,
});
