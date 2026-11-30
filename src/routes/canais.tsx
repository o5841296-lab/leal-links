import { createFileRoute } from "@tanstack/react-router";
import { ListingsBrowser } from "@/components/leal/Listings";

export const Route = createFileRoute("/canais")({
  head: () => ({
    meta: [
      { title: "Canais — Leal Links" },
      { name: "description", content: "Encontre canais por categoria na Leal Links." },
      { property: "og:title", content: "Canais — Leal Links" },
      { property: "og:description", content: "Encontre canais por categoria na Leal Links." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <div className="space-y-4">
      <h1 className="font-display text-3xl tracking-wider">CANAIS</h1>
      <ListingsBrowser kind="canal" />
    </div>
  ),
});
