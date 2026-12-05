import { createFileRoute } from "@tanstack/react-router";
import { SalesPage } from "@/components/matbakh/pages";

export const Route = createFileRoute("/sales")({
  head: () => ({
    meta: [
      { title: "Matbakh | Analyse des ventes" },
      {
        name: "description",
        content: "Ventes par période, par serveur, par mode de paiement et par produit.",
      },
      { property: "og:title", content: "Matbakh | Analyse des ventes" },
      {
        property: "og:description",
        content: "Ventes par période, par serveur, par mode de paiement et par produit.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SalesPage,
});
