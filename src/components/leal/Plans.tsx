import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLeal } from "./AppShell";

const GROUP_PLANS = [
  { key: "normal", name: "GRUPO NORMAL", price: "R$0", info: ["1 grupo", "Sem destaque"], cta: "QUERO DIVULGAR MEU GRUPO", tone: "border-border", btn: "secondary" as const },
  { key: "semanal", name: "GRUPO VIP SEMANAL", price: "R$10", info: ["7 dias", "1 grupo", "1 VIP"], cta: "QUERO VIP SEMANAL", tone: "border-vip-light", btn: "light" as const },
  { key: "mensal", name: "GRUPO VIP MENSAL", price: "R$25", per: "por mês", badge: "MAIS VENDIDO", info: ["30 dias", "6 grupos", "2 VIPs (topo azul + destaque)"], cta: "QUERO VIP MENSAL", tone: "border-vip-strong shadow-vip", btn: "strong" as const },
  { key: "bimestral", name: "GRUPO VIP 2 MESES", price: "R$45", badge: "ECONOMIZE R$5", info: ["60 dias", "7 grupos", "2 VIPs"], cta: "QUERO VIP 2 MESES", tone: "border-vip-purple", btn: "purple" as const },
] as const;

const BTN: Record<string, string> = {
  light: "bg-vip-light text-background hover:bg-vip-light/90",
  strong: "bg-vip-strong text-primary-foreground hover:bg-vip-strong/90",
  purple: "bg-vip-purple text-primary-foreground hover:bg-vip-purple/90",
};

export function PlansSection() {
  const { openGenerate } = useLeal();
  return (
    <section className="space-y-6">
      <h2 className="font-display text-2xl tracking-wider">PLANOS · GRUPO</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {GROUP_PLANS.map((p) => (
          <div key={p.key} className={`relative flex flex-col rounded-lg border-2 bg-card p-5 ${p.tone}`}>
            {"badge" in p && (
              <span className="absolute -top-3 left-4 rounded bg-gerar px-2 py-0.5 text-xs font-bold text-gerar-foreground">{p.badge}</span>
            )}
            <h3 className="font-display text-lg tracking-wide">{p.name}</h3>
            <p className="mt-2 font-display text-4xl">
              {p.price} {"per" in p && <span className="text-sm text-muted-foreground">{p.per}</span>}
            </p>
            <ul className="my-4 space-y-1 text-sm text-muted-foreground">
              {p.info.map((i) => (
                <li key={i} className="flex gap-2"><Check className="h-4 w-4 shrink-0 text-primary" />{i}</li>
              ))}
            </ul>
            <Button
              variant={p.btn === "secondary" ? "secondary" : "default"}
              className={`mt-auto h-auto whitespace-normal py-3 ${BTN[p.btn] ?? ""}`}
              onClick={() => openGenerate(p.key)}
            >
              {p.cta}
            </Button>
          </div>
        ))}
      </div>
      <h2 className="font-display text-2xl tracking-wider">PLANOS · CANAL</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col rounded-lg border-2 border-border bg-card p-5">
          <h3 className="font-display text-lg tracking-wide">CANAL NORMAL</h3>
          <p className="mt-2 font-display text-4xl">R$0</p>
          <p className="my-4 text-sm text-muted-foreground">1 canal, sem destaque.</p>
          <Button variant="secondary" className="mt-auto h-auto whitespace-normal py-3" onClick={() => openGenerate("normal")}>
            QUERO DIVULGAR MEU CANAL
          </Button>
        </div>
        <div className="flex flex-col rounded-lg border-2 border-primary bg-card p-5 shadow-vip">
          <h3 className="font-display text-lg tracking-wide">CANAL VIP <span className="text-primary">· DESTAQUE</span></h3>
          <p className="mt-2 font-display text-4xl">R$10 <span className="text-sm text-muted-foreground">por mês</span></p>
          <p className="my-4 text-sm text-muted-foreground">1 canal com selo VIP no topo, 30 dias.</p>
          <Button className="mt-auto h-auto whitespace-normal py-3" onClick={() => openGenerate("canal_vip")}>
            QUERO DIVULGAR MEU CANAL VIP
          </Button>
        </div>
      </div>
    </section>
  );
}
