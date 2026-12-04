import { createFileRoute, Link } from "@tanstack/react-router";
import { ListingsBrowser } from "@/components/leal/Listings";
import { PlansSection } from "@/components/leal/Plans";
import { Waitlist } from "@/components/leal/Waitlist";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "REF LINKS - A referência em links" },
      { name: "description", content: "Grupos de WhatsApp e Telegram por categoria. Entre sem cadastro ou divulgue o seu grupo no REF LINKS." },
      { property: "og:title", content: "REF LINKS" },
      { property: "og:description", content: "REF LINKS - A referência em links." },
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
        <div className="flex items-end justify-between gap-3">
          <h2 className="font-display text-2xl tracking-wider">EM DESTAQUE</h2>
          <Link to="/grupos" className="shrink-0 text-sm text-primary">Ver todos →</Link>
        </div>
        <ListingsBrowser limit={12} />
      </section>
      <PlansSection />
    </div>
  );
}
