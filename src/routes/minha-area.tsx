import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { BadgeCheck, LogOut, AlertTriangle, MessageCircle, ImagePlus, Send, Megaphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AuthPanel } from "@/components/leal/AuthPanel";
import { ListingPhoto, hideBrokenImage } from "@/components/leal/Eagle";
import { PlatformTag } from "@/components/leal/Listings";
import { useSession } from "@/hooks/use-session";
import { supabase } from "@/integrations/supabase/client";
import { createListing, getMe, redeemReleaseCode, sendSupport, updatePhoto } from "@/lib/leal.functions";
import { deviceId, fmtNum, resizeImage } from "@/lib/client-utils";
import { CATEGORIES, VIP_MORE, expiryWarning, formatBR, whatsappLink } from "@/lib/plans";

export const Route = createFileRoute("/minha-area")({
  head: () => ({
    meta: [
      { title: "Minha Área — REF LINKS" },
      { name: "description", content: "Divulgue seu grupo e acompanhe seus códigos, compras e atendimento no REF LINKS." },
      { property: "og:title", content: "Minha Área — REF LINKS" },
      { property: "og:description", content: "Divulgue seu grupo e acompanhe seus códigos, compras e atendimento." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: MinhaArea,
});

function useSignOut() {
  const qc = useQueryClient();
  return async () => {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
  };
}

function MinhaArea() {
  const { session, ready } = useSession();
  const me = useServerFn(getMe);
  const signOut = useSignOut();
  const userId = session?.user.id;
  const { data, isLoading } = useQuery({
    queryKey: ["me", userId],
    queryFn: () => me({ data: { deviceId: deviceId() } }),
    enabled: !!userId,
  });
  if (!ready) return null;
  if (!session)
    return (
      <div className="mx-auto max-w-sm space-y-4 rounded-lg border border-border bg-card p-6">
        <h1 className="font-display text-2xl tracking-wider">MINHA ÁREA</h1>
        <p className="text-sm text-muted-foreground">Crie sua conta ou entre para divulgar seu grupo.</p>
        <AuthPanel />
      </div>
    );
  if (isLoading || !data) return <p className="text-center text-muted-foreground">Carregando...</p>;
  if ("banned" in data) {
    void supabase.auth.signOut();
    return <p className="text-center font-display text-2xl text-destructive">Seu acesso foi bloqueado</p>;
  }
  if (!data.account)
    return (
      <div className="text-center">
        <p>{data.isOwner ? "Esta é a conta do dono. Use o PAINEL DO DONO." : "Não foi possível abrir sua conta agora."}</p>
        <Button variant="link" onClick={signOut}>Sair</Button>
      </div>
    );
  return <Dashboard data={data as Ok} />;
}

type MeData = Awaited<ReturnType<typeof getMe>>;
type Ok = Extract<MeData, { listings: unknown }> & { account: NonNullable<Extract<MeData, { listings: unknown }>["account"]> };

function Dashboard({ data }: { data: Ok }) {
  const a = data.account;
  const qc = useQueryClient();
  const signOut = useSignOut();
  const refresh = () => qc.invalidateQueries({ queryKey: ["me"] });
  const warn = a.vipActive ? expiryWarning(a.expires_at) : null;
  const expired = !a.rawPlanIsNormal && !a.isInfinite && a.status === "active" && !a.vipActive;
  const renew = whatsappLink(`Olá! Quero renovar meu VIP. Minha conta: ${a.login}`);
  const wantVip = whatsappLink(`Olá! Quero virar VIP. Minha conta: ${a.login}`);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-3xl tracking-wider">MINHA ÁREA</h1>
          <p className="truncate text-sm text-muted-foreground">{a.login}</p>
        </div>
        <Button variant="ghost" onClick={signOut}><LogOut /> Sair</Button>
      </div>

      {a.status === "pending" && (
        <Banner tone="warning" text="PENDENTE / AGUARDANDO PAGAMENTO. Pague via PIX e chame no WhatsApp para o dono liberar.">
          <a href={whatsappLink(`Olá! Quero liberar meu VIP. Minha conta: ${a.login}`)} target="_blank" rel="noreferrer"><MessageCircle /> CHAMAR NO WHATSAPP</a>
        </Banner>
      )}
      {warn !== null && (
        <Banner tone="warning" text={warn === 0 ? "Seu VIP vence HOJE!" : warn === 1 ? "Seu VIP vence em 1 dia!" : "Seu VIP vence em 3 dias!"}>
          <a href={renew} target="_blank" rel="noreferrer">RENOVAR AGORA</a>
        </Banner>
      )}
      {expired && (
        <Banner tone="danger" text="Seu VIP venceu. Seus grupos continuam no ar, mas sem destaque. Renove para colocar mais.">
          <a href={renew} target="_blank" rel="noreferrer">RENOVAR AGORA</a>
        </Banner>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Plano atual" value={a.plan} />
        <Stat label="VIP" value={a.vipActive ? "ATIVO" : "NÃO ATIVO"} accent={a.vipActive} />
        <Stat label="Meus grupos" value={a.groupLimit === null ? `${a.groupCount} · sem limite` : `${a.groupCount} de ${a.groupLimit}`} />
      </div>

      <Tabs defaultValue="grupos">
        <TabsList className="grid h-auto w-full grid-cols-2 gap-1 sm:grid-cols-4">
          <TabsTrigger value="grupos">MEUS GRUPOS</TabsTrigger>
          <TabsTrigger value="codigos">MEUS CÓDIGOS</TabsTrigger>
          <TabsTrigger value="compras">MINHAS COMPRAS</TabsTrigger>
          <TabsTrigger value="atendente">ATENDENTE</TabsTrigger>
        </TabsList>

        <TabsContent value="grupos" className="space-y-4 pt-2">
          <Groups data={data} wantVip={wantVip} onDone={refresh} />
        </TabsContent>

        <TabsContent value="codigos" className="space-y-4 pt-2">
          <RedeemCode onDone={refresh} />
          {data.codes.length === 0 && <p className="text-muted-foreground">Você ainda não usou nenhum código.</p>}
          {data.codes.map((c) => (
            <div key={c.id} className="rounded-lg border border-border bg-card p-3 text-sm">
              <p className="font-mono font-bold">{c.code} <span className="text-muted-foreground">· USADO</span></p>
              <p className="text-xs text-muted-foreground">Liberou {c.plan} em {formatBR(c.used_at)}</p>
            </div>
          ))}
        </TabsContent>

        <TabsContent value="compras" className="space-y-4 pt-2">
          <div className="space-y-2 rounded-lg border border-border bg-card p-4 text-sm">
            <p>Plano atual: <b>{a.plan}</b> · VIP {a.vipActive ? "ativo" : "não ativo"}</p>
            {!a.rawPlanIsNormal && <p>Comprou em: <b>{formatBR(a.purchased_at)}</b></p>}
            {!a.rawPlanIsNormal && !a.isInfinite && <p>Vence em: <b>{formatBR(a.expires_at)}</b></p>}
            {a.rawPlanIsNormal && <p className="text-muted-foreground">Conta NORMAL: 1 grupo, sem data pra sair.</p>}
            {!a.isInfinite && (
              <Button asChild size="sm">
                <a href={a.rawPlanIsNormal ? wantVip : renew} target="_blank" rel="noreferrer">
                  <BadgeCheck /> {a.rawPlanIsNormal ? "QUERO VIRAR VIP" : "RENOVAR VIP"}
                </a>
              </Button>
            )}
          </div>
          {data.codes.length === 0 && <p className="text-muted-foreground">Nenhuma compra registrada ainda.</p>}
          {data.codes.map((c) => (
            <div key={c.id} className="rounded-lg border border-border bg-card p-3 text-sm">
              <p className="font-bold">VIP {c.plan}</p>
              <p className="text-xs text-muted-foreground">
                Comprou em: {formatBR(c.used_at)}{!c.forever && ` · Vence em: ${formatBR(c.expires_at)}`}
              </p>
            </div>
          ))}
        </TabsContent>

        <TabsContent value="atendente" className="pt-2">
          <Support support={data.support} onDone={refresh} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Groups({ data, wantVip, onDone }: { data: Ok; wantVip: string; onDone: () => void }) {
  const a = data.account;
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-gerar py-4 font-display text-2xl font-bold tracking-widest text-gerar-foreground shadow-gerar transition hover:brightness-110"
      >
        <Megaphone className="h-6 w-6" /> DIVULGAR MEU GRUPO
      </button>
      {open && !a.canGroup && (
        <div className="space-y-3 rounded-lg border border-primary bg-card p-5 text-center">
          <p className="font-display text-xl tracking-wide">{VIP_MORE}</p>
          <Button asChild><a href={wantVip} target="_blank" rel="noreferrer"><MessageCircle /> QUERO VIRAR VIP</a></Button>
        </div>
      )}
      {open && a.canGroup && <CreateForm onDone={() => { setOpen(false); onDone(); }} />}
      {data.listings.length === 0 && <p className="text-muted-foreground">Você ainda não divulgou nenhum grupo.</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        {data.listings.map((l) => <MyListing key={l.id} l={l} onDone={onDone} />)}
      </div>
    </>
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
      <AlertTriangle className={`shrink-0 ${tone === "warning" ? "text-warning" : "text-destructive"}`} />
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

function CreateForm({ onDone }: { onDone: () => void }) {
  const create = useServerFn(createListing);
  const [name, setName] = useState("");
  const [link, setLink] = useState("");
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("OUTROS");
  const [photo, setPhoto] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);

  return (
    <form
      className="space-y-4 rounded-lg border border-primary bg-card p-5"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
          const r = await create({ data: { name, link, category, ...(photo ? { photo } : {}) } });
          if ("error" in r && r.error) toast.error(r.error);
          else {
            toast.success("Grupo divulgado!");
            onDone();
          }
        } catch {
          toast.error("Confira os dados. O link precisa começar com https://");
        } finally {
          setBusy(false);
        }
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="nome">NOME DO GRUPO</Label>
          <Input id="nome" value={name} onChange={(e) => setName(e.target.value)} required />
        </div>
        <div className="space-y-1">
          <Label htmlFor="link">LINK DO GRUPO</Label>
          <Input id="link" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://chat.whatsapp.com/... ou https://t.me/..." required />
        </div>
        <div className="space-y-1">
          <Label>CATEGORIA</Label>
          <Select value={category} onValueChange={(v) => setCategory(v as (typeof CATEGORIES)[number])}>
            <SelectTrigger aria-label="Categoria"><SelectValue /></SelectTrigger>
            <SelectContent>{CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="foto">FOTO DO GRUPO</Label>
          <Input id="foto" type="file" accept="image/*" onChange={async (e) => {
            const f = e.target.files?.[0];
            if (f) setPhoto(await resizeImage(f));
          }} />
        </div>
      </div>
      <Button type="submit" disabled={busy}>{busy ? "Salvando..." : "DIVULGAR"}</Button>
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
        <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <PlatformTag link={l.link} />
          <span>{l.category} · {l.status === "active" ? "No ar" : l.status === "paused" ? "Pausado (denúncias)" : "Banido"}</span>
        </p>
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
      <form
        className="space-y-2 rounded-lg border border-border bg-card p-4"
        onSubmit={async (e) => {
          e.preventDefault();
          await send({ data: { body, ...(image ? { image } : {}) } });
          setBody("");
          setImage(undefined);
          setKey((k) => k + 1);
          toast.success("Mensagem enviada ao atendente!");
          onDone();
        }}
      >
        <Label htmlFor="atendente-msg">Fale com o atendente</Label>
        <Textarea id="atendente-msg" value={body} onChange={(e) => setBody(e.target.value)} placeholder="Escreva sua mensagem..." />
        <Input key={key} type="file" accept="image/*" aria-label="Enviar foto" onChange={async (e) => {
          const f = e.target.files?.[0];
          if (f) setImage(await resizeImage(f, 900));
        }} />
        <Button type="submit" disabled={!body.trim()}><Send /> ENVIAR</Button>
      </form>
      {support.map((s) => (
        <div key={s.id} className="space-y-2 rounded-lg border border-border bg-card p-4 text-sm">
          <p className="text-xs text-muted-foreground">{formatBR(s.created_at)}</p>
          <p>{s.body}</p>
          {s.image_url && <img src={s.image_url} alt="" className="max-h-48 rounded" loading="lazy" onError={hideBrokenImage} />}
          {s.reply ? (
            <p className="rounded bg-accent p-2"><b className="text-primary">Atendente:</b> {s.reply}</p>
          ) : (
            <p className="text-xs text-muted-foreground">Aguardando resposta...</p>
          )}
        </div>
      ))}
    </section>
  );
}
