import { createFileRoute } from "@tanstack/react-router";
import { PosPage } from "@/components/matbakh/pages";

export const Route = createFileRoute("/pos")({
  head: () => ({
    meta: [
      { title: "Matbakh | Caisse" },
      { name: "description", content: "Encaisser une vente et voir ses ventes du jour." },
      { property: "og:title", content: "Matbakh | Caisse" },
      { property: "og:description", content: "Encaisser une vente et voir ses ventes du jour." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PosPage,
});
