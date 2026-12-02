import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Crown, LogOut, AlertTriangle, MessageCircle, ImagePlus, Send, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LoginForm } from "@/components/leal/LoginForm";
import { ListingPhoto, hideBrokenImage } from "@/components/leal/Eagle";
import { useSession } from "@/hooks/use-session";
import { supabase } from "@/integrations/supabase/client";
import { createListing, getMe, redeemReleaseCode, sendSupport, updatePhoto } from "@/lib/leal.functions";
import { deviceId, fmtNum, resizeImage } from "@/lib/client-utils";
import { CATEGORIES, expiryWarning, formatBR, whatsappLink } from "@/lib/plans";

export const Route = createFileRoute("/minha-area")({
  head: () => ({
    meta: [
      { title: "Minha Área — Leal Links" },
      { name: "description", content: "Gerencie seus grupos, canais e seu VIP na Leal Links." },
      { property: "og:title", content: "Minha Área — Leal Links" },
      { property: "og:description", content: "Gerencie seus grupos, canais e seu VIP." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: MinhaArea,
});

function useMe(enabled: boolean) {
  const me = useServerFn(getMe);
  return useQuery({ queryKey: ["me"], queryFn: () => me({ data: { deviceId: deviceId() } }), enabled });
}

function MinhaArea() {
  const { session, ready } = useSession();
  const { data, isLoading } = useMe(!!session);
  if (!ready) return null;
  if (!session) return <LoginForm title="MINHA ÁREA" />;
  if (isLoading || !data) return <p className="text-center text-muted-foreground">Carregando...</p>;
  if ("banned" in data) {
    void supabase.auth.signOut();
    return <p className="text-center font-display text-2xl text-destructive">Seu acesso foi bloqueado</p>;
  }
  if (!data.account)
    return (
      <div className="text-center">
        <p>Esta conta não tem código de cliente.</p>
        <Button variant="link" onClick={() => supabase.auth.signOut()}>Sair</Button>
      </div>
    );
  return <Dashboard data={data as Ok} />;
}

type MeData = Awaited<ReturnType<typeof getMe>>;
type Ok = Extract<MeData, { listings: unknown }> & { account: NonNullable<Extract<MeData, { listings: unknown }>["account"]> };

function Dashboard({ data }: { data: Ok }) {
  const a = data.account;
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: ["me"] });
  const warn = a.vipActive ? expiryWarning(a.expires_at) : null;
  const expired = !a.rawPlanIsNormal && !a.isInfinite && a.status === "active" && !a.vipActive;
  const renew = whatsappLink(`Olá! Quero renovar meu VIP. Meu login: ${a.login}`);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl tracking-wider">OLÁ, {a.login.toUpperCase()}</h1>
        <Button variant="ghost" onClick={() => supabase.auth.signOut()}><LogOut /> Sair</Button>
      </div>

      {a.status === "pending" && (
        <Banner tone="warning" text="PENDENTE / AGUARDANDO PAGAMENTO. Pague via PIX e chame no WhatsApp para o dono liberar.">
          <a href={whatsappLink(`Olá! Quero liberar meu VIP. Meu login: ${a.login}`)} target="_blank" rel="noreferrer"><MessageCircle /> CHAMAR NO WHATSAPP</a>
        </Banner>
      )}
      {warn !== null && (
        <Banner
          tone="warning"
          text={warn === 0 ? "Seu VIP vence HOJE!" : warn === 1 ? "Seu VIP vence em 1 dia!" : "Seu VIP vence em 3 dias!"}
        >
          <a href={renew} target="_blank" rel="noreferrer">RENOVAR AGORA</a>
        </Banner>
      )}
      {expired && (
        <Banner tone="danger" text="Seu VIP venceu. Seus grupos continuam no ar, mas sem selo VIP. Renove para criar novos.">
          <a href={renew} target="_blank" rel="noreferrer">RENOVAR AGORA</a>
        </Banner>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Plano atual" value={a.plan} />
        <Stat label="VIP" value={a.vipActive ? "ATIVO" : "NÃO ATIVO"} accent={a.vipActive} />
        <Stat label="Grupos que ainda pode criar" value={`${a.groups_limit - a.groups_used} de ${a.groups_limit}`} />
        <Stat label="VIPs restantes" value={`${a.vip_limit - a.vip_used} de ${a.vip_limit}`} />
        {a.channels_limit > 0 && <Stat label="Canais que ainda pode criar" value={`${a.channels_limit - a.channels_used} de ${a.channels_limit}`} />}
      </div>
      {!a.rawPlanIsNormal && (
        <div className="flex flex-wrap items-center gap-4 rounded-lg border border-border bg-card p-4 text-sm">
          <Clock className="h-4 w-4 text-primary" />
          <span>Comprou em: <b>{formatBR(a.purchased_at)}</b></span>
          {!a.isInfinite && <span>Vence em: <b>{formatBR(a.expires_at)}</b></span>}
          {!a.isInfinite && (
            <Button asChild size="sm" className="ml-auto"><a href={renew} target="_blank" rel="noreferrer"><Crown /> RENOVAR VIP</a></Button>
          )}
        </div>
      )}
      {a.rawPlanIsNormal && (
        <Button asChild variant="outline"><a href={whatsappLink(`Olá! Quero virar VIP. Meu login: ${a.login}`)} target="_blank" rel="noreferrer"><Crown /> QUERO VIRAR VIP</a></Button>
      )}

      <RedeemCode onDone={refresh} />

      {(a.canGroup || a.canChannel) && <CreateForm a={a} onDone={refresh} />}

      <section className="space-y-3">
        <h2 className="font-display text-2xl tracking-wider">MEUS GRUPOS E CANAIS</h2>
        {data.listings.length === 0 && <p className="text-muted-foreground">Nada cadastrado ainda.</p>}
        <div className="grid gap-3 sm:grid-cols-2">
          {data.listings.map((l) => (
            <MyListing key={l.id} l={l} onDone={refresh} />
          ))}
        </div>
      </section>

      <Support support={data.support} onDone={refresh} />
    </div>
  );
}

function RedeemCode({ onDone }: { onDone: () => void }) {
  const redeem = useServerFn(redeemReleaseCode);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="space-y-2 rounded-lg border border-border bg-card p-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        try {
          const r = await redeem({ data: { code } });
          if ("error" in r && r.error) setError(r.error);
          else {
            toast.success("Código aceito! Seu plano foi liberado.");
            setCode("");
            onDone();
          }
        } catch {
          setError("Não foi possível liberar agora. Tente de novo.");
        } finally {
          setBusy(false);
        }
      }}
    >
      <Label htmlFor="codigo-liberacao">Digite seu código de liberação</Label>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
        <Input id="codigo-liberacao" value={code} onChange={(e) => setCode(e.target.value)} placeholder="REF-XXXX-XXXX" autoComplete="off" maxLength={40} />
        <Button type="submit" disabled={busy || !code.trim()}>{busy ? "Liberando..." : "LIBERAR"}</Button>
      </div>
      {error && <p className="text-sm font-semibold text-destructive">{error}</p>}
    </form>
  );
}

function Banner({ tone, text, children }: { tone: "warning" | "danger"; text: string; children: React.ReactNode }) {
  return (
    <div className={`flex flex-wrap items-center gap-3 rounded-lg border p-4 ${tone === "warning" ? "border-warning bg-warning/10" : "border-destructive bg-destructive/10"}`}>
      <AlertTriangle className={tone === "warning" ? "text-warning" : "text-destructive"} />
      <p className="min-w-0 flex-1 font-semibold">{text}</p>
      <Button asChild size="sm" className="bg-gerar text-gerar-foreground hover:bg-gerar/90">{children}</Button>
    </div>
  );
}

function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={`font-display text-2xl tracking-wide ${accent ? "text-primary" : ""}`}>{value}</p>
    </div>
  );
}

function CreateForm({ a, onDone }: { a: Ok["account"]; onDone: () => void }) {
  const create = useServerFn(createListing);
  const [kind, setKind] = useState<"grupo" | "canal">(a.canGroup ? "grupo" : "canal");
  const [name, setName] = useState("");
  const [link, setLink] = useState("");
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("OUTROS");
  const [photo, setPhoto] = useState<string | undefined>();
  const [vip, setVip] = useState(true);
  const [busy, setBusy] = useState(false);
  const canVip = a.vipActive && a.vip_used < a.vip_limit;

  return (
    <form
      className="space-y-4 rounded-lg border border-primary bg-card p-5"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
          const r = await create({ data: { kind, name, link, category, vip: canVip && vip, ...(photo ? { photo } : {}) } });
          if ("error" in r && r.error) toast.error(r.error);
          else {
            toast.success("Cadastrado!");
            setName("");
            setLink("");
            setPhoto(undefined);
            onDone();
          }
        } catch {
          toast.error("Confira os dados. O link precisa começar com https://");
        } finally {
          setBusy(false);
        }
      }}
    >
      <h2 className="font-display text-xl tracking-wider">CADASTRAR</h2>
      <div className="flex gap-2">
        {a.canGroup && <Button type="button" variant={kind === "grupo" ? "default" : "secondary"} onClick={() => setKind("grupo")}>GRUPO</Button>}
        {a.canChannel && <Button type="button" variant={kind === "canal" ? "default" : "secondary"} onClick={() => setKind("canal")}>CANAL</Button>}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="nome">Nome</Label>
          <Input id="nome" value={name} onChange={(e) => setName(e.target.value)} required />
        </div>
        <div className="space-y-1">
          <Label htmlFor="link">{kind === "canal" ? "LINK DO CANAL" : "LINK DO GRUPO"}</Label>
          <Input id="link" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://..." required />
        </div>
        <div className="space-y-1">
          <Label>Categoria</Label>
          <Select value={category} onValueChange={(v) => setCategory(v as (typeof CATEGORIES)[number])}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>{CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="foto">{kind === "canal" ? "ENVIAR FOTO DO CANAL" : "ENVIAR FOTO DO GRUPO"}</Label>
          <Input id="foto" type="file" accept="image/*" onChange={async (e) => {
            const f = e.target.files?.[0];
            if (f) setPhoto(await resizeImage(f));
          }} />
        </div>
      </div>
      {canVip && (
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={vip} onCheckedChange={(v) => setVip(v === true)} />
          Marcar como VIP ({a.vip_limit - a.vip_used} restante)
        </label>
      )}
      <Button type="submit" disabled={busy}>{busy ? "Salvando..." : "CADASTRAR"}</Button>
    </form>
  );
}

function MyListing({ l, onDone }: { l: Ok["listings"][number]; onDone: () => void }) {
  const upd = useServerFn(updatePhoto);
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className={`flex gap-3 rounded-lg border bg-card p-4 ${l.is_vip ? "border-primary" : "border-border"}`}>
      <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded bg-secondary">
        <ListingPhoto src={l.photo_url} alt="" eagleClassName="h-full w-full" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-display tracking-wide">{l.name} {l.is_vip && <span className="text-xs text-primary">· VIP</span>}</p>
        <p className="text-xs text-muted-foreground">{l.kind === "canal" ? "Canal" : "Grupo"} · {l.category} · {l.status === "active" ? "No ar" : l.status === "paused" ? "Pausado (denúncias)" : "Banido"}</p>
        <p className="text-xs text-muted-foreground">{fmtNum(l.views)} viram · {fmtNum(l.joins)} entraram</p>
        <input ref={ref} type="file" accept="image/*" className="hidden" onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          await upd({ data: { id: l.id, photo: await resizeImage(f) } });
          toast.success("Foto trocada!");
          onDone();
        }} />
        <Button size="sm" variant="outline" className="mt-2" onClick={() => ref.current?.click()}><ImagePlus /> TROCAR FOTO</Button>
      </div>
    </div>
  );
}

function Support({ support, onDone }: { support: Ok["support"]; onDone: () => void }) {
  const send = useServerFn(sendSupport);
  const [body, setBody] = useState("");
  const [image, setImage] = useState<string | undefined>();
  const [key, setKey] = useState(0);
  return (
    <section className="space-y-3">
      <h2 className="font-display text-2xl tracking-wider">SUPORTE</h2>
      <form
        className="space-y-2 rounded-lg border border-border bg-card p-4"
        onSubmit={async (e) => {
          e.preventDefault();
          await send({ data: { body, ...(image ? { image } : {}) } });
          setBody("");
          setImage(undefined);
          setKey((k) => k + 1);
          toast.success("Mensagem enviada ao dono!");
          onDone();
        }}
      >
        <Textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="Escreva sua mensagem..." />
        <Input key={key} type="file" accept="image/*" onChange={async (e) => {
          const f = e.target.files?.[0];
          if (f) setImage(await resizeImage(f, 900));
        }} />
        <Button type="submit" disabled={!body.trim()}><Send /> ENVIAR</Button>
      </form>
      {support.map((s) => (
        <div key={s.id} className="space-y-2 rounded-lg border border-border bg-card p-4 text-sm">
          <p className="text-xs text-muted-foreground">{formatBR(s.created_at)}</p>
          <p>{s.body}</p>
          {s.image_url && <img src={s.image_url} alt="" className="max-h-48 rounded" onError={hideBrokenImage} />}
          {s.reply ? (
            <p className="rounded bg-accent p-2"><b className="text-primary">Dono:</b> {s.reply}</p>
          ) : (
            <p className="text-xs text-muted-foreground">Aguardando resposta...</p>
          )}
        </div>
      ))}
    </section>
  );
}
