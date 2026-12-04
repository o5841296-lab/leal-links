import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { LogIn, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { ownerChangePassword, ownerCheckRecovery, ownerPrepare, ownerRecover } from "@/lib/leal.functions";
import { newPasswordError, ownerEmail } from "@/lib/owner";
import { PasswordInput } from "./PasswordInput";
import { useLeal } from "./leal-context";

const WRONG = "Código ou senha do dono incorretos";
const formClass = "mx-auto max-w-sm space-y-4 rounded-lg border border-border bg-card p-6";

export function OwnerLogin() {
  const { verify } = useLeal();
  const prepare = useServerFn(ownerPrepare);
  const [forgot, setForgot] = useState(false);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (forgot) return <OwnerRecover onBack={() => setForgot(false)} />;

  return (
    <form
      className={formClass}
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        try {
          await verify();
          const { ok } = await prepare({ data: { code } });
          if (!ok) {
            setError(WRONG);
            return;
          }
          const { error: err } = await supabase.auth.signInWithPassword({ email: ownerEmail(code), password });
          if (err) setError(WRONG);
        } catch {
          setError(WRONG);
        } finally {
          setBusy(false);
        }
      }}
    >
      <h1 className="font-display text-2xl tracking-wider">PAINEL DO DONO</h1>
      <div className="space-y-1">
        <Label htmlFor="codigo-dono">Código do Dono</Label>
        <Input id="codigo-dono" value={code} onChange={(e) => setCode(e.target.value)} autoComplete="username" autoCapitalize="characters" />
      </div>
      <div className="space-y-1">
        <Label htmlFor="senha-dono">Senha</Label>
        <PasswordInput id="senha-dono" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
      </div>
      {error && <p className="text-sm font-semibold text-destructive">{error}</p>}
      <Button type="submit" className="w-full" disabled={busy || !code || !password}>
        <LogIn /> ENTRAR
      </Button>
      <Button type="button" variant="link" className="w-full" onClick={() => setForgot(true)}>
        ESQUECI A SENHA
      </Button>
    </form>
  );
}

function NewPasswordFields({ password, confirm, onPassword, onConfirm }: { password: string; confirm: string; onPassword: (v: string) => void; onConfirm: (v: string) => void }) {
  return (
    <>
      <div className="space-y-1">
        <Label htmlFor="nova-senha">Nova senha</Label>
        <PasswordInput id="nova-senha" value={password} onChange={(e) => onPassword(e.target.value)} autoComplete="new-password" />
      </div>
      <div className="space-y-1">
        <Label htmlFor="confirmar-senha">Confirmar nova senha</Label>
        <PasswordInput id="confirmar-senha" value={confirm} onChange={(e) => onConfirm(e.target.value)} autoComplete="new-password" />
      </div>
    </>
  );
}

function OwnerRecover({ onBack }: { onBack: () => void }) {
  const check = useServerFn(ownerCheckRecovery);
  const recover = useServerFn(ownerRecover);
  const [recovery, setRecovery] = useState("");
  const [valid, setValid] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  return (
    <form
      className={formClass}
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        try {
          if (!valid) {
            const { ok } = await check({ data: { recovery } });
            if (ok) setValid(true);
            else setError("Código de recuperação incorreto");
            return;
          }
          const problem = newPasswordError(password, confirm);
          if (problem) {
            setError(problem);
            return;
          }
          const r = await recover({ data: { recovery, password, confirm } });
          if ("error" in r) setError(r.error);
          else {
            toast.success("Senha trocada! Entre com a nova senha.");
            onBack();
          }
        } catch {
          setError("Não foi possível trocar a senha. Tente de novo.");
        } finally {
          setBusy(false);
        }
      }}
    >
      <h1 className="font-display text-2xl tracking-wider">ESQUECI A SENHA</h1>
      {!valid ? (
        <div className="space-y-1">
          <Label htmlFor="codigo-recuperacao">Código de recuperação</Label>
          <PasswordInput id="codigo-recuperacao" value={recovery} onChange={(e) => setRecovery(e.target.value)} autoComplete="off" />
        </div>
      ) : (
        <NewPasswordFields password={password} confirm={confirm} onPassword={setPassword} onConfirm={setConfirm} />
      )}
      {error && <p className="text-sm font-semibold text-destructive">{error}</p>}
      <Button type="submit" className="w-full" disabled={busy || (valid ? !password || !confirm : !recovery)}>
        {valid ? "SALVAR NOVA SENHA" : "CONTINUAR"}
      </Button>
      <Button type="button" variant="link" className="w-full" onClick={onBack}>
        VOLTAR
      </Button>
    </form>
  );
}

export function ChangeOwnerPassword() {
  const change = useServerFn(ownerChangePassword);
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}><KeyRound /> MUDAR MINHA SENHA</Button>
      <Dialog open={open} onOpenChange={(o) => { setOpen(o); setError(""); setPassword(""); setConfirm(""); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>MUDAR MINHA SENHA</DialogTitle></DialogHeader>
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              const problem = newPasswordError(password, confirm);
              if (problem) {
                setError(problem);
                return;
              }
              setBusy(true);
              setError("");
              try {
                const r = await change({ data: { password, confirm } });
                if ("error" in r) setError(r.error);
                else {
                  toast.success("Senha trocada!");
                  setOpen(false);
                  setPassword("");
                  setConfirm("");
                }
              } catch {
                setError("Não foi possível trocar a senha. Tente de novo.");
              } finally {
                setBusy(false);
              }
            }}
          >
            <NewPasswordFields password={password} confirm={confirm} onPassword={setPassword} onConfirm={setConfirm} />
            {error && <p className="text-sm font-semibold text-destructive">{error}</p>}
            <Button type="submit" className="w-full" disabled={busy || !password || !confirm}>SALVAR NOVA SENHA</Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
