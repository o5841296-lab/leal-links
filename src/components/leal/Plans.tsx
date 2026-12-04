import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLeal } from "./leal-context";
import { PLAN_RULES, SITE_NAME, whatsappLink } from "@/lib/plans";

const VIP_INFO = ["Quantos grupos quiser", "No topo com destaque"];

const VIP_PLANS = [
  { key: "semanal", name: "GRUPO VIP SEMANAL", info: ["7 dias", ...VIP_INFO], cta: "QUERO VIP SEMANAL", tone: "border-vip-light", btn: "bg-vip-light text-background hover:bg-vip-light/90" },
  { key: "mensal", name: "GRUPO VIP MENSAL", per: "por mês", badge: "MAIS VENDIDO", info: ["30 dias", ...VIP_INFO], cta: "QUERO VIP MENSAL", tone: "border-vip-strong shadow-vip", btn: "bg-vip-strong text-primary-foreground hover:bg-vip-strong/90" },
  { key: "bimestral", name: "GRUPO VIP 2 MESES", badge: "ECONOMIZE R$5", info: ["60 dias", ...VIP_INFO], cta: "QUERO VIP 2 MESES", tone: "border-vip-purple", btn: "bg-vip-purple text-primary-foreground hover:bg-vip-purple/90" },
] as const;

export function PlansSection() {
  const { divulgar } = useLeal();
  return (
    <section className="space-y-6">
      <h2 className="font-display text-2xl tracking-wider">PLANOS</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col rounded-lg border-2 border-border bg-card p-5">
          <h3 className="font-display text-lg tracking-wide">GRUPO NORMAL</h3>
          <p className="mt-2 font-display text-4xl">R$0</p>
          <ul className="my-4 space-y-1 text-sm text-muted-foreground">
            {["1 grupo", "Sem destaque", "Sem data pra sair"].map((i) => (
              <li key={i} className="flex gap-2"><Check className="h-4 w-4 shrink-0 text-primary" />{i}</li>
            ))}
          </ul>
          <Button variant="secondary" className="mt-auto h-auto whitespace-normal py-3" onClick={divulgar}>
            QUERO DIVULGAR MEU GRUPO
          </Button>
        </div>
        {VIP_PLANS.map((p) => (
          <div key={p.key} className={`relative flex flex-col rounded-lg border-2 bg-card p-5 ${p.tone}`}>
            {"badge" in p && (
              <span className="absolute -top-3 left-4 rounded bg-gerar px-2 py-0.5 text-xs font-bold text-gerar-foreground">{p.badge}</span>
            )}
            <h3 className="font-display text-lg tracking-wide">{p.name}</h3>
            <p className="mt-2 font-display text-4xl">
              R${PLAN_RULES[p.key].price} {"per" in p && <span className="text-sm text-muted-foreground">{p.per}</span>}
            </p>
            <ul className="my-4 space-y-1 text-sm text-muted-foreground">
              {p.info.map((i) => (
                <li key={i} className="flex gap-2"><Check className="h-4 w-4 shrink-0 text-primary" />{i}</li>
              ))}
            </ul>
            <Button asChild className={`mt-auto h-auto whitespace-normal py-3 ${p.btn}`}>
              <a
                href={whatsappLink(`Olá! Quero o VIP ${PLAN_RULES[p.key].label} (R$${PLAN_RULES[p.key].price}) no ${SITE_NAME}.`)}
                target="_blank"
                rel="noreferrer"
              >
                {p.cta}
              </a>
            </Button>
          </div>
        ))}
      </div>
      <p className="text-sm text-muted-foreground">
        Pagou o VIP no WhatsApp? Você recebe um código e digita em MINHA ÁREA → MEUS CÓDIGOS.
      </p>
    </section>
  );
}
