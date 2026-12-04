import { createContext, useContext } from "react";

export type AuthMode = "choose" | "signup" | "signin";

export interface LealContext {
  /** Shows the "verificação de segurança" screen once per visit, when the owner has it on. */
  verify: () => Promise<void>;
  /** Opens the CRIAR CONTA window. */
  openAuth: (mode?: AuthMode) => void;
  /** DIVULGAR: goes to Minha Área when signed in, otherwise opens CRIAR CONTA. */
  divulgar: () => void;
}

export const LealCtx = createContext<LealContext | null>(null);

export function useLeal(): LealContext {
  const c = useContext(LealCtx);
  if (!c) throw new Error("useLeal outside provider");
  return c;
}

/** Set before signing in so the visitor lands on Minha Área once the session exists. */
export const AFTER_LOGIN_KEY = "ref_after_login";
