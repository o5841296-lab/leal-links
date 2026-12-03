// Client-safe plan rules for REF LINKS. "infinito" is secret: never list it in client-facing choices.
export const SITE_NAME = "REF LINKS";
export const SITE_SLOGAN = "REF LINKS - A referência em links.";
export const VIP_MORE = "Vire VIP pra colocar mais";

export type PlanId = "normal" | "semanal" | "mensal" | "bimestral" | "canal_vip" | "infinito";

export interface PlanRule {
  label: string;
  /** How many groups the plan allows; null means as many as the customer wants. */
  groups: number | null;
  /** Always 0: the site lists groups only. Kept because the accounts table still has the column. */
  channels: number;
  /** How many groups get the VIP highlight; null means all of them. */
  vip: number | null;
  days: number | null;
  price: number;
}

export const PLAN_RULES: Record<PlanId, PlanRule> = {
  normal: { label: "NORMAL", groups: 1, channels: 0, vip: 0, days: null, price: 0 },
  semanal: { label: "SEMANAL", groups: null, channels: 0, vip: null, days: 7, price: 10 },
  mensal: { label: "MENSAL", groups: null, channels: 0, vip: null, days: 30, price: 25 },
  bimestral: { label: "2 MESES", groups: null, channels: 0, vip: null, days: 60, price: 45 },
  // Legacy plan from when the site had channels: no longer offered, existing holders count as VIP.
  canal_vip: { label: "VIP", groups: null, channels: 0, vip: null, days: 30, price: 10 },
  infinito: { label: "VIP", groups: null, channels: 0, vip: null, days: null, price: 0 },
};

/** VIP plans a customer can request (never infinito). */
export const PUBLIC_VIP_PLANS = ["semanal", "mensal", "bimestral"] as const;
/** Plans the owner can grant. */
export const OWNER_PLANS = ["semanal", "mensal", "bimestral", "infinito"] as const;

/** Fields an account gets when a plan is released (by the owner or by a release code). */
export function planGrant(plan: PlanId, now: Date = new Date()) {
  const rule = PLAN_RULES[plan];
  return {
    plan,
    status: "active",
    groups_limit: rule.groups ?? 0,
    channels_limit: rule.channels,
    vip_limit: rule.vip ?? 0,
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

/** Same list for WhatsApp and Telegram groups. "+DEZOITO" is always written exactly like this. */
export const CATEGORIES = ["JOGOS", "MÚSICA", "RESENHA", "FUTEBOL", "FILMES", "MEMES", "+DEZOITO", "OUTROS"] as const;

/** Which app a group link opens, for the green WhatsApp / blue Telegram tag. */
export function linkPlatform(link: string): "whatsapp" | "telegram" | null {
  let host = "";
  try {
    host = new URL(link).hostname.toLowerCase();
  } catch {
    return null;
  }
  if (host === "t.me" || host === "telegram.me" || host === "telegram.dog" || host.endsWith(".t.me")) return "telegram";
  if (host === "wa.me" || host === "whatsapp.com" || host.endsWith(".whatsapp.com")) return "whatsapp";
  return null;
}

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

/** How many groups the account may have right now; null means no limit. Without an active VIP it is always 1. */
export function groupLimit(a: AccountState, now: Date = new Date()): number | null {
  if (!isVipActive(a, now)) return PLAN_RULES.normal.groups;
  return isPlanId(a.plan) ? PLAN_RULES[a.plan].groups : PLAN_RULES.normal.groups;
}

/** Whether the account, already holding groupCount groups, may add one more. */
export function canCreateGroup(a: AccountState, groupCount: number, now: Date = new Date()): boolean {
  if (a.banned) return false;
  const limit = groupLimit(a, now);
  return limit === null || groupCount < limit;
}

/** Whether a group shows the VIP highlight: the owner's VIP must be active, and the plan must cover this group. */
export function showsAsVip(a: AccountState, flagged: boolean, now: Date = new Date()): boolean {
  if (!isVipActive(a, now)) return false;
  return isPlanId(a.plan) && PLAN_RULES[a.plan].vip === null ? true : flagged;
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
