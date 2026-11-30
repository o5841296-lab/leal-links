import { createFileRoute, Link } from "@tanstack/react-router";
import { ListingsBrowser } from "@/components/leal/Listings";
import { PlansSection } from "@/components/leal/Plans";
import { Waitlist } from "@/components/leal/Waitlist";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Leal Links — Divulgue seu link aqui na Leal" },
      { name: "description", content: "Grupos e canais divulgados na Leal Links. Gere seu código grátis ou VIP." },
      { property: "og:title", content: "Leal Links" },
      { property: "og:description", content: "Divulgue seu link aqui na Leal" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <div className="space-y-12">
      <Waitlist />
      <section className="space-y-4">
        <div className="flex items-end justify-between">
          <h2 className="font-display text-2xl tracking-wider">EM DESTAQUE</h2>
          <Link to="/grupos" className="text-sm text-primary">Ver todos →</Link>
        </div>
        <ListingsBrowser kind="all" limit={12} />
      </section>
      <PlansSection />
    </div>
  );
}
