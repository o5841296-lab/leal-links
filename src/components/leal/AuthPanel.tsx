import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { LogIn, Mail, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { checkAccess } from "@/lib/leal.functions";
import { deviceId } from "@/lib/client-utils";
import { AFTER_LOGIN_KEY, useLeal, type AuthMode } from "./leal-context";
import { PasswordInput } from "./PasswordInput";

function GoogleLogo() {
  return (
    <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="size-[18px] shrink-0">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
  );
}

/** CRIAR CONTA / ENTRAR: Google or e-mail + password. Old "leal1234" logins still work on ENTRAR. */
export function AuthPanel({ initial = "choose" }: { initial?: AuthMode }) {
  const { verify } = useLeal();
  const check = useServerFn(checkAccess);
  const [mode, setMode] = useState<AuthMode>(initial);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);

  function go(next: AuthMode) {
    setError("");
    setInfo("");
    setMode(next);
  }

  // Called straight from the click so the browser lets the Google window open.
  async function google() {
    setError("");
    sessionStorage.setItem(AFTER_LOGIN_KEY, "1");
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
      extraParams: { prompt: "select_account" },
    });
    if (result.error) {
      sessionStorage.removeItem(AFTER_LOGIN_KEY);
      setError("Não foi possível entrar com o Google. Tente de novo.");
    }
  }

  async function submit() {
    setBusy(true);
    setError("");
    setInfo("");
    try {
      await verify();
      const { blocked } = await check({ data: { deviceId: deviceId() } });
      if (blocked) {
        setError("Seu acesso foi bloqueado");
        return;
      }
      sessionStorage.setItem(AFTER_LOGIN_KEY, "1");
      const typed = email.trim().toLowerCase();
      if (mode === "signup") {
        const { data, error: err } = await supabase.auth.signUp({
          email: typed,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (err) {
          sessionStorage.removeItem(AFTER_LOGIN_KEY);
          setError(
            /registered|exists/i.test(err.message)
              ? "Este e-mail já tem conta. Aperte ENTRAR."
              : "Não foi possível criar a conta. Confira o e-mail e use uma senha com 6 caracteres ou mais.",
          );
        } else if (!data.session) {
          setInfo("Enviamos um link para o seu e-mail. Abra ele para entrar.");
        }
        return;
      }
      // Accounts from the old code system typed only a login, with no "@".
      const address = typed.includes("@") ? typed : `${typed.replace(/[^a-z0-9]/g, "")}@lealinks.app`;
      const { error: err } = await supabase.auth.signInWithPassword({ email: address, password });
      if (err) {
        sessionStorage.removeItem(AFTER_LOGIN_KEY);
        setError("E-mail ou senha incorretos.");
      }
    } catch {
      setError("Não foi possível continuar agora. Tente de novo.");
    } finally {
      setBusy(false);
    }
  }

  if (mode === "choose") {
    return (
      <div className="space-y-3">
        <Button
          type="button"
          onClick={google}
          className="h-11 w-full gap-[10px] rounded-md border border-[#8E918F] bg-[#131314] px-3 text-sm font-medium leading-5 text-[#E3E3E3] hover:bg-[#131314]/80"
        >
          <GoogleLogo />
          Continuar com Google
        </Button>
        <Button type="button" variant="secondary" className="h-11 w-full gap-[10px] px-3 text-sm font-medium" onClick={() => go("signup")}>
          <Mail className="size-[18px]" />
          E-MAIL + SENHA
        </Button>
        {error && <p className="text-sm font-semibold text-destructive">{error}</p>}
        <p className="text-center text-sm text-muted-foreground">
          Já tem conta?{" "}
          <button type="button" className="font-semibold text-primary underline" onClick={() => go("signin")}>
            ENTRAR
          </button>
        </p>
      </div>
    );
  }

  const signup = mode === "signup";
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <div className="space-y-1">
        <Label htmlFor="auth-email">{signup ? "Seu e-mail" : "E-mail (ou login antigo)"}</Label>
        <Input
          id="auth-email"
          type={signup ? "email" : "text"}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="voce@email.com"
          autoComplete={signup ? "email" : "username"}
          required
        />
      </div>
      <div className="space-y-1">
        <Label htmlFor="auth-senha">{signup ? "Crie uma senha" : "Senha"}</Label>
        <PasswordInput
          id="auth-senha"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete={signup ? "new-password" : "current-password"}
          minLength={signup ? 6 : undefined}
          required
        />
        {signup && <p className="text-xs text-muted-foreground">Pelo menos 6 caracteres.</p>}
      </div>
      {error && <p className="text-sm font-semibold text-destructive">{error}</p>}
      {info && <p className="text-sm font-semibold text-success">{info}</p>}
      <Button type="submit" className="w-full" disabled={busy || !email || !password}>
        {signup ? <UserPlus /> : <LogIn />} {signup ? "CRIAR CONTA" : "ENTRAR"}
      </Button>
      <div className="flex flex-wrap justify-between gap-2 text-sm">
        <button type="button" className="text-muted-foreground underline" onClick={() => go("choose")}>
          Voltar
        </button>
        <button type="button" className="font-semibold text-primary underline" onClick={() => go(signup ? "signin" : "signup")}>
          {signup ? "Já tenho conta" : "Criar conta nova"}
        </button>
      </div>
    </form>
  );
}
