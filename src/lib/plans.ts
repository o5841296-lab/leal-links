// Client-safe plan rules for Leal Links. "infinito" is secret: never list it in client-facing choices.
export type PlanId = "normal" | "semanal" | "mensal" | "bimestral" | "canal_vip" | "infinito";

export interface PlanRule {
  label: string;
  groups: number;
  channels: number;
  vip: number;
  days: number | null;
  price: number;
}

export const PLAN_RULES: Record<PlanId, PlanRule> = {
  normal: { label: "NORMAL", groups: 1, channels: 1, vip: 0, days: null, price: 0 },
  semanal: { label: "SEMANAL", groups: 1, channels: 0, vip: 1, days: 7, price: 10 },
  mensal: { label: "MENSAL", groups: 6, channels: 0, vip: 2, days: 30, price: 25 },
  bimestral: { label: "2 MESES", groups: 7, channels: 0, vip: 2, days: 60, price: 45 },
  canal_vip: { label: "CANAL VIP", groups: 0, channels: 1, vip: 1, days: 30, price: 10 },
  infinito: { label: "VIP", groups: 7, channels: 1, vip: 2, days: null, price: 0 },
};

/** VIP plans a customer can request (never infinito). */
export const PUBLIC_VIP_PLANS = ["semanal", "mensal", "bimestral", "canal_vip"] as const;
/** Plans the owner can grant. */
export const OWNER_PLANS = ["semanal", "mensal", "bimestral", "canal_vip", "infinito"] as const;

/** Fields an account gets when a plan is released (by the owner or by a release code). */
export function planGrant(plan: PlanId, now: Date = new Date()) {
  const rule = PLAN_RULES[plan];
  return {
    plan,
    status: "active",
    groups_limit: rule.groups,
    channels_limit: rule.channels,
    vip_limit: rule.vip,
    groups_used: 0,
    channels_used: 0,
    vip_used: 0,
    purchased_at: now.toISOString(),
    expires_at: rule.days ? new Date(now.getTime() + rule.days * 86400000).toISOString() : null,
  };
}

// ---------- one-time release codes (REF-XXXX-XXXX) ----------
export const RELEASE_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const INVALID_RELEASE_CODE = "Código inválido ou já utilizado";

export function formatReleaseCode(chars: string): string {
  return `REF-${chars.slice(0, 4)}-${chars.slice(4, 8)}`;
}

export function normalizeReleaseCode(typed: string): string {
  return typed.trim().toUpperCase();
}

/** Only a code that was never used and not cancelled can be redeemed. */
export function canRedeem(status: string): boolean {
  return status === "active";
}

export function releaseCodeStatusLabel(status: string): string {
  return status === "active" ? "ATIVO" : status === "used" ? "USADO" : "CANCELADO";
}

export const SITE_LIMIT = 8000;
export const CHANNEL_LIMIT = 500;

export const CATEGORIES = [
  "VENDAS",
  "NAMORO",
  "JOGOS",
  "NOTÍCIAS",
  "FIGURINHAS",
  "AMIZADE",
  "RESTRITO",
  "OUTROS",
] as const;

export const REPORT_REASONS = ["Conteúdo ilegal", "Golpe", "Spam", "Outro"] as const;
export const REPORTS_TO_PAUSE = 3;

export interface AccountState {
  plan: string;
  status: string;
  expires_at: string | null;
  banned?: boolean;
}

export function isPlanId(v: string): v is PlanId {
  return v in PLAN_RULES;
}

/** VIP is active when the plan is paid, released by the owner, and not expired (infinito never expires). */
export function isVipActive(a: AccountState, now: Date = new Date()): boolean {
  if (a.plan === "normal" || a.status !== "active" || a.banned) return false;
  if (a.plan === "infinito") return true;
  if (!a.expires_at) return false;
  return new Date(a.expires_at).getTime() > now.getTime();
}

/** Whether the account may still create a listing of this kind. */
export function canCreate(
  a: AccountState & { groups_limit: number; channels_limit: number; groups_used: number; channels_used: number },
  kind: "grupo" | "canal",
  now: Date = new Date(),
): boolean {
  if (a.banned || a.status !== "active") return false;
  if (a.plan !== "normal" && !isVipActive(a, now)) return false;
  return kind === "grupo" ? a.groups_used < a.groups_limit : a.channels_used < a.channels_limit;
}

/** Days until expiry warning: returns 3, 1, 0 (today) or null. */
export function expiryWarning(expires_at: string | null, now: Date = new Date()): number | null {
  if (!expires_at) return null;
  const ms = new Date(expires_at).getTime() - now.getTime();
  if (ms <= 0) return null;
  const days = ms / 86400000;
  if (days <= 1 && new Date(expires_at).toDateString() === now.toDateString()) return 0;
  if (days <= 1) return 1;
  if (days <= 3) return 3;
  return null;
}

export function displayPlan(plan: string): string {
  return isPlanId(plan) ? PLAN_RULES[plan].label : plan.toUpperCase();
}

export function formatBR(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} às ${p(d.getHours())}:${p(d.getMinutes())}`;
}

export const WHATSAPP_NUMBER = "5511964556850";
export const PIX_KEY = "[SUA CHAVE PIX AQUI]";

export function whatsappLink(text: string, number: string = WHATSAPP_NUMBER): string {
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}
