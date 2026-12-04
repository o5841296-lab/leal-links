import { createFileRoute } from "@tanstack/react-router";
import { ListingsBrowser } from "@/components/leal/Listings";

export const Route = createFileRoute("/grupos")({
  head: () => ({
    meta: [
      { title: "Grupos — REF LINKS" },
      { name: "description", content: "Encontre grupos de WhatsApp e Telegram por categoria no REF LINKS." },
      { property: "og:title", content: "Grupos — REF LINKS" },
      { property: "og:description", content: "Encontre grupos de WhatsApp e Telegram por categoria no REF LINKS." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <div className="space-y-4">
      <h1 className="font-display text-3xl tracking-wider">GRUPOS</h1>
      <ListingsBrowser />
    </div>
  ),
});
