import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { checkAccess } from "@/lib/leal.functions";
import { deviceId } from "@/lib/client-utils";
import { useLeal } from "./AppShell";
import { PasswordInput } from "./PasswordInput";

export function LoginForm({ title }: { title: string }) {
  const { verify } = useLeal();
  const check = useServerFn(checkAccess);
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  return (
    <form
      className="mx-auto max-w-sm space-y-4 rounded-lg border border-border bg-card p-6"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        try {
          await verify();
          const { blocked } = await check({ data: { deviceId: deviceId() } });
          if (blocked) {
            setError("Seu acesso foi bloqueado");
            return;
          }
          const clean = login.trim().toLowerCase().replace(/[^a-z0-9]/g, "");
          const { error: err } = await supabase.auth.signInWithPassword({
            email: `${clean}@lealinks.app`,
            password,
          });
          if (err) setError("Login ou senha incorretos.");
        } finally {
          setBusy(false);
        }
      }}
    >
      <h1 className="font-display text-2xl tracking-wider">{title}</h1>
      <div className="space-y-1">
        <Label htmlFor="login">Login</Label>
        <Input id="login" value={login} onChange={(e) => setLogin(e.target.value)} placeholder="leal8472" autoComplete="username" />
      </div>
      <div className="space-y-1">
        <Label htmlFor="senha">Senha</Label>
        <PasswordInput id="senha" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
      </div>
      {error && <p className="text-sm font-semibold text-destructive">{error}</p>}
      <Button type="submit" className="w-full" disabled={busy || !login || !password}>
        <LogIn /> ENTRAR
      </Button>
      <p className="text-center text-xs text-muted-foreground">Não tem código? Aperte GERAR CÓDIGO lá em cima.</p>
    </form>
  );
}
