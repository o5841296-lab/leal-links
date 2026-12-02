import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { KeyRound, Crown, UserPlus, Copy, MessageCircle, Trash2, LogOut, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ChangeOwnerPassword, OwnerLogin } from "@/components/leal/OwnerAuth";
import { hideBrokenImage } from "@/components/leal/Eagle";
import { useSession } from "@/hooks/use-session";
import { supabase } from "@/integrations/supabase/client";
import {
  getMe,
  ownerCreateReleaseCode,
  ownerGenerate,
  ownerListingAction,
  ownerReleaseCodeAction,
  ownerOverview,
  ownerReply,
  ownerSetPlan,
  ownerSetVerification,
  ownerUnban,
} from "@/lib/leal.functions";
import { deviceId } from "@/lib/client-utils";
import { OWNER_PLANS, PLAN_RULES, displayPlan, formatBR, isPlanId, isVipActive, releaseCodeStatusLabel } from "@/lib/plans";

export const Route = createFileRoute("/painel")({
  head: () => ({
    meta: [
      { title: "Painel do Dono — Leal Links" },
      { name: "description", content: "Área restrita do dono da Leal Links." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Painel do Dono — Leal Links" },
      { property: "og:description", content: "Área restrita." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Painel,
});

type OwnerPlan = (typeof OWNER_PLANS)[number];
const planName = (p: string) => (p === "infinito" ? "INFINITO" : displayPlan(p));

function Painel() {
  const { session, ready } = useSession();
  const me = useServerFn(getMe);
  const { data } = useQuery({
    queryKey: ["me", session?.user.id],
    queryFn: () => me({ data: { deviceId: deviceId() } }),
    enabled: !!session,
  });
  if (!ready) return null;
  if (!session) return <OwnerLogin />;
  if (!data) return <p className="text-center text-muted-foreground">Carregando...</p>;
  // A customer session never opens the panel: it only sees the owner sign-in.
  if ("banned" in data || !data.isOwner) return <OwnerLogin />;
  return <OwnerPanel />;
}

function OwnerPanel() {
  const [q, setQ] = useState("");
  const overview = useServerFn(ownerOverview);
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["owner", q], queryFn: () => overview({ data: { q } }) });
  const refresh = () => qc.invalidateQueries({ queryKey: ["owner"] });
  const act = useServerFn(ownerListingAction);
  const setPlan = useServerFn(ownerSetPlan);
  const unban = useServerFn(ownerUnban);
  const codeAct = useServerFn(ownerReleaseCodeAction);
  const setVerif = useServerFn(ownerSetVerification);
  const [creds, setCreds] = useState<{ login: string; password: string } | null>(null);
  const [vipFor, setVipFor] = useState<{ userId: string; login: string } | null>(null);
  const [direct, setDirect] = useState(false);

  async function listing(id: string, action: "delete" | "approve" | "ban") {
    if (action !== "approve" && !confirm(action === "delete" ? "Apagar este grupo?" : "Banir grupo e dono?")) return;
    await act({ data: { id, action } });
    toast.success("Feito!");
    refresh();
  }

  if (!data) return <p className="text-center text-muted-foreground">Carregando painel...</p>;
  const c = data.counts;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl tracking-wider">PAINEL DO DONO</h1>
        <Button variant="ghost" onClick={() => supabase.auth.signOut()}><LogOut /> Sair</Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-4">
        <Box label="Total no site" value={`${c.total} / ${c.siteLimit}`} />
        <Box label="Canais (limite oculto)" value={`${c.channels} / ${c.channelLimit}`} />
        <Box label="Lista de espera" value={String(c.waitlist)} />
        <div className="flex items-center justify-between rounded-lg border border-border bg-card p-4">
          <span className="flex items-center gap-2 text-sm"><ShieldCheck className="h-4 w-4 text-primary" /> Verificação</span>
          <Switch checked={data.verification} onCheckedChange={async (v) => { await setVerif({ data: { on: v } }); refresh(); }} aria-label="LIGAR/DESLIGAR VERIFICAÇÃO" />
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <GenerateZap onCreds={setCreds} />
        <Button variant="secondary" onClick={() => setDirect(true)}><UserPlus /> LIBERAR DIRETO</Button>
        <ChangeOwnerPassword />
      </div>

      <Tabs defaultValue="usuarios">
        <TabsList className="flex h-auto flex-wrap">
          <TabsTrigger value="usuarios">USUÁRIOS</TabsTrigger>
          <TabsTrigger value="grupos">GRUPOS</TabsTrigger>
          <TabsTrigger value="denuncias">DENÚNCIAS ({data.reports.length})</TabsTrigger>
          <TabsTrigger value="banidos">BANIDOS</TabsTrigger>
          <TabsTrigger value="suporte">SUPORTE ({data.support.filter((s) => !s.reply).length})</TabsTrigger>
          <TabsTrigger value="codigos">MEUS CÓDIGOS GERADOS ({data.codes.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="codigos" className="space-y-2">
          {data.codes.length === 0 && <p className="text-muted-foreground">Nenhum código gerado. Use o LIBERAR DIRETO.</p>}
          {data.codes.map((k) => (
            <div key={k.id} className="space-y-2 rounded-lg border border-border bg-card p-3 text-sm" data-testid="release-code">
              <div className="min-w-0">
                <p className="font-mono font-bold">
                  {k.code}{" "}
                  <span className={k.status === "active" ? "text-success" : k.status === "used" ? "text-muted-foreground" : "text-destructive"}>
                    · {releaseCodeStatusLabel(k.status)}
                  </span>
                </p>
                <p className="text-xs text-muted-foreground">
                  Plano: {planName(k.plan)} · Vence: {codeExpiry(k)}
                  {k.used_login && ` · usado por ${k.used_login} em ${formatBR(k.used_at)}`}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => { navigator.clipboard.writeText(k.code); toast.success("Código copiado!"); }}><Copy /> COPIAR</Button>
                <Button size="sm" variant="secondary" disabled={k.status !== "active"} onClick={async () => {
                  if (!confirm("Cancelar este código? Ele não vai funcionar mais.")) return;
                  await codeAct({ data: { id: k.id, action: "cancel" } });
                  refresh();
                }}>CANCELAR</Button>
                <Button size="sm" variant="destructive" onClick={async () => {
                  if (!confirm("Excluir este código da lista?")) return;
                  await codeAct({ data: { id: k.id, action: "delete" } });
                  refresh();
                }}><Trash2 /> EXCLUIR</Button>
              </div>
            </div>
          ))}
        </TabsContent>

        <TabsContent value="usuarios" className="space-y-3">
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar pelo LOGIN..." />
          {data.users.map((u) => (
            <div key={u.user_id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg border border-border bg-card p-3 text-sm">
              <div className="min-w-0">
                <p className="font-mono font-bold">{u.login} {u.banned && <span className="text-destructive">· BANIDO</span>}</p>
                <p className="text-xs text-muted-foreground">
                  {planName(u.plan)} · {u.status === "pending" ? "PENDENTE" : isVipActive(u) ? "VIP ATIVO" : u.plan === "normal" ? "NORMAL" : "VENCIDO"} · grupos {u.groups_used}/{u.groups_limit} · VIP {u.vip_used}/{u.vip_limit}
                  {u.expires_at && ` · vence ${formatBR(u.expires_at)}`}{u.contact && ` · ${u.contact}`}
                </p>
              </div>
              <Button size="sm" onClick={() => setVipFor({ userId: u.user_id, login: u.login })}><Crown /> VIRAR VIP</Button>
            </div>
          ))}
        </TabsContent>

        <TabsContent value="grupos" className="space-y-2">
          {data.listings.map((l) => (
            <div key={l.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg border border-border bg-card p-3 text-sm">
              <div className="min-w-0">
                <p className="truncate font-bold">{l.name} {l.is_vip && <span className="text-primary">· VIP</span>}</p>
                <p className="truncate text-xs text-muted-foreground">{l.kind} · {l.category} · {l.owner_login} · {l.status} · {l.report_count} denúncias</p>
              </div>
              <div className="flex gap-1">
                <Button asChild size="sm" variant="outline"><a href={l.link} target="_blank" rel="noreferrer">VER</a></Button>
                <Button size="icon" variant="destructive" aria-label="Apagar grupo" onClick={() => listing(l.id, "delete")}><Trash2 /></Button>
              </div>
            </div>
          ))}
        </TabsContent>

        <TabsContent value="denuncias" className="space-y-2">
          {data.reports.length === 0 && <p className="text-muted-foreground">Sem denúncias.</p>}
          {data.reports.map((r) => {
            const l = data.listings.find((x) => x.id === r.listing_id);
            return (
              <div key={r.id} className="space-y-2 rounded-lg border border-border bg-card p-3 text-sm">
                <p><b>{l?.name ?? "?"}</b> ({l?.owner_login}) · {r.reason} · {formatBR(r.created_at)} · {l?.status}</p>
                {r.details && <p className="text-muted-foreground">{r.details}</p>}
                <div className="flex flex-wrap gap-2">
                  {l && <Button asChild size="sm" variant="outline"><a href={l.link} target="_blank" rel="noreferrer">VER GRUPO</a></Button>}
                  <Button size="sm" onClick={() => listing(r.listing_id, "approve")}>APROVAR</Button>
                  <Button size="sm" variant="destructive" onClick={() => listing(r.listing_id, "ban")}>BANIR GRUPO E BANIR DONO</Button>
                </div>
              </div>
            );
          })}
        </TabsContent>

        <TabsContent value="banidos" className="space-y-2">
          {data.bans.length === 0 && <p className="text-muted-foreground">Ninguém banido.</p>}
          {data.bans.map((b) => (
            <div key={b.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg border border-border bg-card p-3 text-sm">
              <p className="min-w-0 truncate">{b.login ?? "—"} · IP {b.ip ?? "—"} · aparelho {b.device_id?.slice(0, 8) ?? "—"}</p>
              <Button size="sm" variant="outline" onClick={async () => { await unban({ data: { banId: b.id } }); refresh(); }}>DESBANIR</Button>
            </div>
          ))}
        </TabsContent>

        <TabsContent value="suporte" className="space-y-2">
          {data.support.length === 0 && <p className="text-muted-foreground">Sem mensagens.</p>}
          {data.support.map((s) => <SupportItem key={s.id} s={s} onDone={refresh} />)}
        </TabsContent>
      </Tabs>

      <Dialog open={!!vipFor} onOpenChange={(o) => !o && setVipFor(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>VIRAR VIP · {vipFor?.login}</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">Login e senha continuam os mesmos. Escolha o plano pago:</p>
          <div className="grid gap-2">
            {OWNER_PLANS.map((p) => (
              <Button key={p} variant={p === "infinito" ? "default" : "outline"} onClick={async () => {
                if (!vipFor) return;
                await setPlan({ data: { userId: vipFor.userId, plan: p } });
                toast.success(`${vipFor.login} agora é ${planName(p)}`);
                setVipFor(null);
                refresh();
              }}>{planName(p)}</Button>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      <DirectDialog open={direct} onOpenChange={setDirect} onCreated={refresh} />
      <CredsDialog creds={creds} onClose={() => setCreds(null)} />
    </div>
  );
}

function Box({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="font-display text-2xl">{value}</p>
    </div>
  );
}

function GenerateZap({ onCreds }: { onCreds: (c: { login: string; password: string }) => void }) {
  const gen = useServerFn(ownerGenerate);
  return (
    <Button className="bg-gerar text-gerar-foreground hover:bg-gerar/90" onClick={async () => onCreds(await gen({ data: { plan: "normal" } }))}>
      <KeyRound /> GERAR NOVO CÓDIGO PRO ZAP
    </Button>
  );
}

function codeExpiry(k: { plan: string; status: string; plan_expires_at: string | null }): string {
  const days = isPlanId(k.plan) ? PLAN_RULES[k.plan].days : null;
  if (!days) return "nunca";
  if (k.status === "used") return formatBR(k.plan_expires_at);
  return `${days} dias depois de usado`;
}

function DirectDialog({ open, onOpenChange, onCreated }: { open: boolean; onOpenChange: (o: boolean) => void; onCreated: () => void }) {
  const gen = useServerFn(ownerCreateReleaseCode);
  const [plan, setPlan] = useState<OwnerPlan>("mensal");
  const [busy, setBusy] = useState(false);
  const [made, setMade] = useState<{ code: string; plan: string } | null>(null);
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) setMade(null); onOpenChange(o); }}>
      <DialogContent>
        <DialogHeader><DialogTitle>LIBERAR DIRETO</DialogTitle></DialogHeader>
        <Select value={plan} onValueChange={(v) => setPlan(v as OwnerPlan)}>
          <SelectTrigger aria-label="Plano"><SelectValue /></SelectTrigger>
          <SelectContent>{OWNER_PLANS.map((p) => <SelectItem key={p} value={p}>{planName(p)}{PLAN_RULES[p].days ? ` · ${PLAN_RULES[p].days} dias` : ""}</SelectItem>)}</SelectContent>
        </Select>
        <Button disabled={busy} onClick={async () => {
          setBusy(true);
          try {
            setMade(await gen({ data: { plan } }));
            onCreated();
          } catch {
            toast.error("Não foi possível gerar o código, tente de novo.");
          } finally {
            setBusy(false);
          }
        }}><KeyRound /> GERAR CÓDIGO</Button>
        {made && (
          <div className="space-y-3 rounded-lg border border-primary bg-secondary p-4 text-center">
            <p className="break-all font-mono text-3xl font-bold tracking-wider" data-testid="new-release-code">{made.code}</p>
            <p className="text-xs text-muted-foreground">Vale {planName(made.plan)} · só pode ser usado 1 vez</p>
            <Button className="w-full" onClick={() => { navigator.clipboard.writeText(made.code); toast.success("Código copiado!"); }}><Copy /> COPIAR</Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function CredsDialog({ creds, onClose }: { creds: { login: string; password: string } | null; onClose: () => void }) {
  const text = creds ? `Leal Links\nLogin: ${creds.login}\nSenha: ${creds.password}\nEntre em Minha Área.` : "";
  return (
    <Dialog open={!!creds} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>CÓDIGO GERADO</DialogTitle></DialogHeader>
        <div className="rounded-lg border border-primary bg-secondary p-4 font-mono text-lg">
          <div>Login: <b>{creds?.login}</b></div>
          <div>Senha: <b>{creds?.password}</b></div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Button onClick={() => { navigator.clipboard.writeText(text); toast.success("Copiado!"); }}><Copy /> COPIAR TUDO</Button>
          <Button asChild className="bg-success text-background hover:bg-success/90">
            <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer"><MessageCircle /> MANDAR NO ZAP</a>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function SupportItem({ s, onDone }: { s: { id: string; login: string; body: string; image_url: string | null; reply: string | null; created_at: string }; onDone: () => void }) {
  const reply = useServerFn(ownerReply);
  const [text, setText] = useState(s.reply ?? "");
  return (
    <div className="space-y-2 rounded-lg border border-border bg-card p-3 text-sm">
      <p className="text-xs text-muted-foreground">{s.login} · {formatBR(s.created_at)}</p>
      <p>{s.body}</p>
      {s.image_url && <img src={s.image_url} alt="" className="max-h-56 rounded" onError={hideBrokenImage} />}
      <Textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Responder..." />
      <Button size="sm" disabled={!text.trim()} onClick={async () => { await reply({ data: { id: s.id, reply: text } }); toast.success("Resposta enviada"); onDone(); }}>RESPONDER</Button>
    </div>
  );
}
