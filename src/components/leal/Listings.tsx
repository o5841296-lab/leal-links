import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Search, Eye, Users, Flag, BadgeCheck } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Eagle, ListingPhoto } from "./Eagle";
import { listListings, reportListing, trackJoin, trackViews, type PublicListing } from "@/lib/leal.functions";
import { CATEGORIES, REPORT_REASONS, linkPlatform } from "@/lib/plans";
import { fmtNum } from "@/lib/client-utils";

export function ListingsBrowser({ limit }: { limit?: number }) {
  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");
  const [cat, setCat] = useState("TODOS");
  const list = useServerFn(listListings);
  const views = useServerFn(trackViews);
  const seen = useRef(new Set<string>());

  useEffect(() => {
    const t = setTimeout(() => setDebounced(q), 300);
    return () => clearTimeout(t);
  }, [q]);

  const { data, isLoading } = useQuery({
    queryKey: ["listings", cat, debounced],
    queryFn: () => list({ data: { category: cat, q: debounced } }),
  });
  const items = limit ? (data ?? []).slice(0, limit) : (data ?? []);

  useEffect(() => {
    const fresh = items.map((i) => i.id).filter((id) => !seen.current.has(id));
    if (!fresh.length) return;
    fresh.forEach((id) => seen.current.add(id));
    views({ data: { ids: fresh } }).catch(() => {});
  }, [items, views]);

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Pesquisar grupo..."
          className="h-12 pl-9"
        />
      </div>
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {["TODOS", ...CATEGORIES].map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCat(c)}
            className={`shrink-0 rounded-full border px-4 py-1.5 text-xs font-semibold tracking-wider ${
              cat === c ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground"
            }`}
          >
            {c}
          </button>
        ))}
      </div>
      {isLoading ? (
        <p className="py-10 text-center text-muted-foreground">Carregando...</p>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-12 text-muted-foreground">
          <Eagle className="h-12 w-12 opacity-40" />
          <p>Nenhum grupo encontrado ainda. Seja o primeiro a divulgar!</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((l) => (
            <ListingCard key={l.id} l={l} />
          ))}
        </div>
      )}
    </div>
  );
}

/** Green tag for WhatsApp groups, blue for Telegram. */
export function PlatformTag({ link }: { link: string }) {
  const platform = linkPlatform(link);
  if (!platform) return null;
  return (
    <span
      className={`rounded px-1.5 py-0.5 text-[11px] font-bold tracking-wide text-background ${
        platform === "whatsapp" ? "bg-whatsapp" : "bg-telegram"
      }`}
    >
      {platform === "whatsapp" ? "WhatsApp" : "Telegram"}
    </span>
  );
}

function ListingCard({ l }: { l: PublicListing }) {
  const join = useServerFn(trackJoin);
  const [reportOpen, setReportOpen] = useState(false);
  return (
    <div
      className={`relative flex flex-col overflow-hidden rounded-lg border bg-card ${
        l.vip ? "border-primary shadow-vip" : "border-border"
      }`}
    >
      {l.vip && (
        <div className="flex items-center justify-center gap-1 bg-primary py-1 font-display text-xs tracking-widest text-primary-foreground">
          <BadgeCheck className="h-3 w-3" /> VIP
        </div>
      )}
      <div className="flex gap-3 p-4">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-md bg-secondary">
          <ListingPhoto src={l.photo_url} alt={l.name} eagleClassName="h-full w-full" />
        </div>
        <div className="min-w-0">
          <h3 className="truncate font-display text-lg tracking-wide">{l.name}</h3>
          <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <PlatformTag link={l.link} />
            <span>{l.category}</span>
          </p>
          <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1"><Eye className="h-3 w-3" /> {fmtNum(l.views)} viram</span>
            <span className="flex items-center gap-1"><Users className="h-3 w-3" /> {fmtNum(l.joins)} entraram</span>
          </p>
        </div>
      </div>
      <div className="mt-auto grid grid-cols-[1fr_auto] gap-2 p-4 pt-0">
        <Button asChild onClick={() => join({ data: { id: l.id } }).catch(() => {})}>
          <a href={l.link} target="_blank" rel="noreferrer nofollow">
            ENTRAR NO GRUPO
          </a>
        </Button>
        <Button variant="outline" size="icon" aria-label="Denunciar" onClick={() => setReportOpen(true)}>
          <Flag />
        </Button>
      </div>
      <ReportDialog id={l.id} open={reportOpen} onOpenChange={setReportOpen} />
    </div>
  );
}

function ReportDialog({ id, open, onOpenChange }: { id: string; open: boolean; onOpenChange: (o: boolean) => void }) {
  const report = useServerFn(reportListing);
  const [reason, setReason] = useState<(typeof REPORT_REASONS)[number]>("Golpe");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="font-display tracking-wider">DENUNCIAR</DialogTitle>
        </DialogHeader>
        <RadioGroup value={reason} onValueChange={(v) => setReason(v as (typeof REPORT_REASONS)[number])}>
          {REPORT_REASONS.map((r) => (
            <div key={r} className="flex items-center gap-2">
              <RadioGroupItem value={r} id={`${id}-${r}`} />
              <Label htmlFor={`${id}-${r}`}>{r}</Label>
            </div>
          ))}
        </RadioGroup>
        {reason === "Outro" && (
          <Textarea value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Conte o que aconteceu..." />
        )}
        <Button
          variant="destructive"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              const r = await report({ data: { id, reason, details } });
              toast.success(r.already ? "Você já denunciou este link." : "Denúncia enviada. Obrigado!");
              onOpenChange(false);
            } catch {
              toast.error("Não foi possível enviar.");
            } finally {
              setBusy(false);
            }
          }}
        >
          ENVIAR DENÚNCIA
        </Button>
      </DialogContent>
    </Dialog>
  );
}
