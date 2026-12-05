import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ShieldCheck, UserPlus } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import capa from "@/assets/ref-links-capa.webp.asset.json";
import perfil from "@/assets/ref-links-perfil.webp.asset.json";
import { AuthPanel } from "./AuthPanel";
import { AFTER_LOGIN_KEY, LealCtx, useLeal, type AuthMode } from "./leal-context";
import { getPublicConfig } from "@/lib/leal.functions";
import { useSession } from "@/hooks/use-session";
import { SITE_NAME, SITE_SLOGAN } from "@/lib/plans";

export { useLeal };

const NAV = [
  { to: "/", label: "INÍCIO" },
  { to: "/grupos", label: "GRUPOS" },
  { to: "/minha-area", label: "MINHA ÁREA" },
  { to: "/painel", label: "PAINEL DO DONO" },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const { session, ready } = useSession();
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

  const [auth, setAuth] = useState<{ mode: AuthMode; n: number } | null>(null);
  const openAuth = useCallback((mode: AuthMode = "choose") => setAuth((a) => ({ mode, n: (a?.n ?? 0) + 1 })), []);

  const signedIn = !!session;
  const divulgar = useCallback(() => {
    if (signedIn) void navigate({ to: "/minha-area" });
    else openAuth();
  }, [signedIn, navigate, openAuth]);

  // After CRIAR CONTA / ENTRAR (Google included), go straight to Minha Área.
  useEffect(() => {
    if (!signedIn || sessionStorage.getItem(AFTER_LOGIN_KEY) !== "1") return;
    sessionStorage.removeItem(AFTER_LOGIN_KEY);
    setAuth(null);
    void navigate({ to: "/minha-area" });
  }, [signedIn, navigate]);

  return (
    <LealCtx.Provider value={{ verify, openAuth, divulgar }}>
      <div className="min-h-screen bg-background font-sans text-foreground">
        <header className="border-b border-border bg-card/40">
          <div className="mx-auto max-w-6xl px-4">
            <div className="flex min-h-14 items-center justify-end gap-2 py-2">
              {ready && signedIn && (
                <Button asChild size="sm" variant="secondary">
                  <Link to="/minha-area">MINHA ÁREA</Link>
                </Button>
              )}
              {ready && !signedIn && (
                <>
                  <Button size="sm" variant="ghost" onClick={() => openAuth("signin")}>
                    ENTRAR
                  </Button>
                  <Button onClick={() => openAuth()} className="font-display tracking-wider">
                    <UserPlus /> CRIAR CONTA
                  </Button>
                </>
              )}
            </div>
            <Link to="/" aria-label={`${SITE_NAME} — início`} className="block">
              {/* The whole cover always shows: the box keeps the picture's own 8:3 shape. */}
              <div className="bg-cover-brand aspect-[8/3] w-full overflow-hidden rounded-xl">
                <img src={capa.url} alt={SITE_NAME} width={1600} height={600} fetchPriority="high" className="size-full object-cover" />
              </div>
            </Link>
            <div className="relative -mt-5 flex flex-col items-center gap-1 pb-4 text-center sm:-mt-10">
              <div className="h-20 w-20 overflow-hidden rounded-xl border-4 border-background bg-background sm:h-32 sm:w-32">
                <img src={perfil.url} alt="" width={512} height={512} className="size-full object-cover" />
              </div>
              <p className="font-display text-3xl font-bold tracking-wider">{SITE_NAME}</p>
              <p className="text-sm text-muted-foreground">{SITE_SLOGAN}</p>
            </div>
            <button
              type="button"
              onClick={divulgar}
              className="w-full rounded-lg bg-gerar py-5 font-display text-3xl font-bold tracking-widest text-gerar-foreground shadow-gerar transition hover:brightness-110 sm:text-4xl"
            >
              DIVULGAR AGORA
            </button>
            <nav className="-mx-4 flex gap-1 overflow-x-auto px-4 py-3 sm:justify-center">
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
        <footer className="border-t border-border px-4 py-6 text-center text-xs text-muted-foreground">
          {SITE_SLOGAN} · Pagamento VIP só via PIX no WhatsApp
        </footer>
      </div>
      <Dialog open={!!auth} onOpenChange={(o) => !o && setAuth(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl tracking-wider">
              {auth?.mode === "signin" ? "ENTRAR" : "CRIAR CONTA"}
            </DialogTitle>
            <DialogDescription>Só quem quer divulgar um grupo precisa de conta.</DialogDescription>
          </DialogHeader>
          {auth && <AuthPanel key={auth.n} initial={auth.mode} />}
        </DialogContent>
      </Dialog>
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
