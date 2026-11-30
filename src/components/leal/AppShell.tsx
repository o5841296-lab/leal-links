import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ShieldCheck, Copy, MessageCircle, Crown, Sparkles } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Eagle } from "./Eagle";
import { generateCode, getPublicConfig } from "@/lib/leal.functions";
import { deviceId } from "@/lib/client-utils";
import { PLAN_RULES, PUBLIC_VIP_PLANS, PIX_KEY, whatsappLink, type PlanId } from "@/lib/plans";

type VipPlan = (typeof PUBLIC_VIP_PLANS)[number];

interface Ctx {
  verify: () => Promise<void>;
  openGenerate: (start?: "normal" | VipPlan) => void;
}
const LealCtx = createContext<Ctx | null>(null);
export function useLeal() {
  const c = useContext(LealCtx);
  if (!c) throw new Error("useLeal outside provider");
  return c;
}

const NAV = [
  { to: "/", label: "INÍCIO" },
  { to: "/grupos", label: "GRUPOS" },
  { to: "/canais", label: "CANAIS" },
  { to: "/minha-area", label: "MINHA ÁREA" },
  { to: "/painel", label: "PAINEL DO DONO" },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const [verifying, setVerifying] = useState(false);
  const enabled = useRef(true);
  const passed = useRef(false);
  const cfg = useServerFn(getPublicConfig);

  useEffect(() => {
    cfg().then((c) => (enabled.current = c.verification)).catch(() => {});
  }, [cfg]);

  const verify = useCallback(async () => {
    if (!enabled.current || passed.current) return;
    setVerifying(true);
    await new Promise((r) => setTimeout(r, 1800));
    passed.current = true;
    setVerifying(false);
  }, []);

  const [genOpen, setGenOpen] = useState(false);
  const [genStart, setGenStart] = useState<"normal" | VipPlan | undefined>();
  const openGenerate = useCallback((start?: "normal" | VipPlan) => {
    setGenStart(start);
    setGenOpen(true);
  }, []);

  return (
    <LealCtx.Provider value={{ verify, openGenerate }}>
      <div className="min-h-screen bg-background text-foreground font-sans">
        <header className="border-b border-border bg-card/40">
          <div className="mx-auto max-w-6xl px-4 pt-4">
            <button
              type="button"
              onClick={() => openGenerate()}
              className="w-full rounded-lg bg-gerar py-5 font-display text-3xl font-bold tracking-widest text-gerar-foreground shadow-gerar transition hover:brightness-110 sm:text-4xl"
            >
              GERAR CÓDIGO
            </button>
            <div className="flex flex-col items-center gap-1 py-4">
              <Link to="/" className="flex items-center gap-2">
                <Eagle className="h-10 w-10 text-primary" />
                <span className="font-display text-3xl font-bold tracking-wider">
                  LEAL <span className="text-primary">LINKS</span>
                </span>
              </Link>
              <p className="text-sm text-muted-foreground">Divulgue seu link aqui na Leal</p>
            </div>
            <nav className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-3 sm:justify-center">
              {NAV.map((n) => (
                <Link
                  key={n.to}
                  to={n.to}
                  activeOptions={{ exact: true }}
                  className="shrink-0 rounded-md px-3 py-2 font-display text-sm tracking-wider text-muted-foreground hover:text-foreground"
                  activeProps={{ className: "bg-primary text-primary-foreground hover:text-primary-foreground" }}
                >
                  {n.label}
                </Link>
              ))}
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
        <footer className="border-t border-border py-6 text-center text-xs text-muted-foreground">
          Leal Links · Lealdade acima de tudo · Pagamento VIP só via PIX no WhatsApp
        </footer>
      </div>
      <GenerateDialog open={genOpen} onOpenChange={setGenOpen} start={genStart} verify={verify} />
      {verifying && (
        <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-4 bg-background/95 p-6 text-center">
          <ShieldCheck className="h-14 w-14 animate-pulse text-primary" />
          <p className="font-display text-xl tracking-wide">Executando verificação de segurança...</p>
          <p className="text-sm text-muted-foreground">Verificando se você não é um robô</p>
        </div>
      )}
    </LealCtx.Provider>
  );
}

function GenerateDialog({
  open,
  onOpenChange,
  start,
  verify,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  start: "normal" | VipPlan | undefined;
  verify: () => Promise<void>;
}) {
  const gen = useServerFn(generateCode);
  const [step, setStep] = useState<"choose" | "vip">("choose");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ login: string; password: string; status: string; plan: PlanId } | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setResult(null);
    setError("");
    if (start && start !== "normal") {
      setStep("vip");
      void run(start);
    } else if (start === "normal") {
      setStep("choose");
      void run("normal");
    } else setStep("choose");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  async function run(plan: "normal" | VipPlan) {
    setBusy(true);
    setError("");
    try {
      await verify();
      const r = await gen({ data: { plan, deviceId: deviceId() } });
      if ("error" in r && r.error) setError(r.error);
      else if ("ok" in r && r.ok) setResult(r.ok);
    } catch {
      setError("Não foi possível gerar agora. Tente de novo.");
    } finally {
      setBusy(false);
    }
  }

  const copyText = result ? `Leal Links\nLogin: ${result.login}\nSenha: ${result.password}` : "";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl tracking-wider">GERAR CÓDIGO</DialogTitle>
          <DialogDescription>Seu login e senha são criados na hora e nunca se repetem.</DialogDescription>
        </DialogHeader>

        {error && (
          <p className="rounded-md border border-destructive bg-destructive/15 p-3 text-center font-semibold">{error}</p>
        )}

        {busy && <p className="text-center text-muted-foreground">Gerando seu código...</p>}

        {!busy && !result && step === "choose" && (
          <div className="grid grid-cols-2 gap-3">
            <Button size="lg" variant="secondary" className="h-20 font-display text-xl" onClick={() => run("normal")}>
              NORMAL
            </Button>
            <Button size="lg" className="h-20 font-display text-xl" onClick={() => setStep("vip")}>
              <Crown /> VIP
            </Button>
          </div>
        )}

        {!busy && !result && step === "vip" && (
          <div className="grid gap-2">
            {PUBLIC_VIP_PLANS.map((p) => (
              <Button key={p} variant="outline" className="h-auto justify-between py-3" onClick={() => run(p)}>
                <span className="font-display tracking-wide">
                  {p === "canal_vip" ? "CANAL VIP" : `GRUPO VIP ${PLAN_RULES[p].label}`}
                </span>
                <span className="text-primary">R${PLAN_RULES[p].price}</span>
              </Button>
            ))}
            <Button variant="ghost" onClick={() => setStep("choose")}>Voltar</Button>
          </div>
        )}

        {result && (
          <div className="space-y-3">
            <div className="rounded-lg border border-primary bg-secondary p-4 font-mono text-lg">
              <div>Login: <b>{result.login}</b></div>
              <div>Senha: <b>{result.password}</b></div>
            </div>
            <Button
              className="w-full"
              onClick={() => {
                navigator.clipboard.writeText(copyText);
                toast.success("Login e senha copiados!");
              }}
            >
              <Copy /> COPIAR LOGIN E SENHA
            </Button>
            {result.status === "pending" ? (
              <div className="space-y-2 rounded-md border border-warning bg-warning/10 p-3 text-sm">
                <p className="font-display text-base tracking-wide text-warning">PENDENTE · AGUARDANDO PAGAMENTO</p>
                <p>
                  Pague R${PLAN_RULES[result.plan].price} via PIX ({PIX_KEY}) e chame no WhatsApp com seu login. Assim que o dono
                  liberar, seu VIP ativa.
                </p>
                <Button asChild className="w-full bg-success text-background hover:bg-success/90">
                  <a
                    href={whatsappLink(`Olá! Quero liberar o VIP ${PLAN_RULES[result.plan].label}. Meu login: ${result.login}`)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <MessageCircle /> CHAMAR NO WHATSAPP
                  </a>
                </Button>
              </div>
            ) : (
              <p className="flex items-center gap-2 text-sm text-success">
                <Sparkles className="h-4 w-4" /> Liberado! Entre na Minha Área e cadastre 1 grupo + 1 canal.
              </p>
            )}
            <Button asChild variant="secondary" className="w-full" onClick={() => onOpenChange(false)}>
              <Link to="/minha-area">IR PARA MINHA ÁREA</Link>
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
