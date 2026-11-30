import { createFileRoute } from "@tanstack/react-router";
import { ListingsBrowser } from "@/components/leal/Listings";

export const Route = createFileRoute("/grupos")({
  head: () => ({
    meta: [
      { title: "Grupos — Leal Links" },
      { name: "description", content: "Encontre grupos por categoria na Leal Links." },
      { property: "og:title", content: "Grupos — Leal Links" },
      { property: "og:description", content: "Encontre grupos por categoria na Leal Links." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <div className="space-y-4">
      <h1 className="font-display text-3xl tracking-wider">GRUPOS</h1>
      <ListingsBrowser kind="grupo" />
    </div>
  ),
});
