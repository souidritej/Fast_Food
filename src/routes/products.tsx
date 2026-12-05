import { createFileRoute } from "@tanstack/react-router";
import { ProductsPage } from "@/components/matbakh/pages";

export const Route = createFileRoute("/products")({
  head: () => ({
    meta: [
      { title: "Matbakh | Produits" },
      { name: "description", content: "Liste des produits, catégories et prix en TND." },
      { property: "og:title", content: "Matbakh | Produits" },
      { property: "og:description", content: "Liste des produits, catégories et prix en TND." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProductsPage,
});
