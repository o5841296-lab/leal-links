import { getRequestIP } from "@tanstack/react-start/server";
import { PLAN_RULES, type PlanId } from "./plans";

export async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

export function requestIp(): string {
  try {
    return getRequestIP({ xForwardedFor: true }) ?? "";
  } catch {
    return "";
  }
}

const LOWER = "abcdefghijkmnpqrstuvwxyz";
const UPPER = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const DIGITS = "23456789";

function pick(set: string): string {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return set[(arr[0] ?? 0) % set.length] ?? "a";
}

export function randomPassword(): string {
  const all = LOWER + UPPER + DIGITS;
  const chars = [pick(LOWER), pick(UPPER), pick(DIGITS), pick(all), pick(all), pick(all), pick(all), pick(all)];
  for (let i = chars.length - 1; i > 0; i--) {
    const j = Number(pick("0123456789")) % (i + 1);
    const t = chars[i]!;
    chars[i] = chars[j]!;
    chars[j] = t;
  }
  return chars.join("");
}

export function loginEmail(login: string): string {
  return `${login}@lealinks.app`;
}

export async function isBlocked(ip: string, deviceId: string): Promise<boolean> {
  const db = await admin();
  const filters: string[] = [];
  if (ip) filters.push(`ip.eq.${ip}`);
  if (deviceId) filters.push(`device_id.eq.${deviceId}`);
  if (!filters.length) return false;
  const { count } = await db.from("bans").select("id", { count: "exact", head: true }).or(filters.join(","));
  return (count ?? 0) > 0;
}

/** Creates a unique login + password account. VIP plans start pending unless activate=true. */
export async function createAccount(opts: {
  plan: PlanId;
  activate: boolean;
  ip: string;
  deviceId: string;
  contact?: string;
}) {
  const db = await admin();
  const password = randomPassword();
  for (let attempt = 0; attempt < 12; attempt++) {
    const digits = attempt < 6 ? 4 : 6;
    let n = "";
    for (let i = 0; i < digits; i++) n += pick("0123456789");
    const login = `leal${n}`;
    const { data: exists } = await db.from("accounts").select("user_id").eq("login", login).maybeSingle();
    if (exists) continue;
    const { data, error } = await db.auth.admin.createUser({
      email: loginEmail(login),
      password,
      email_confirm: true,
    });
    if (error || !data.user) continue;
    const rule = PLAN_RULES[opts.plan];
    const active = opts.plan === "normal" || opts.activate;
    const now = new Date();
    const { error: insErr } = await db.from("accounts").insert({
      user_id: data.user.id,
      login,
      plan: opts.plan,
      status: active ? "active" : "pending",
      groups_limit: rule.groups,
      channels_limit: rule.channels,
      vip_limit: rule.vip,
      purchased_at: active && opts.plan !== "normal" ? now.toISOString() : null,
      expires_at: active && rule.days ? new Date(now.getTime() + rule.days * 86400000).toISOString() : null,
      ip: opts.ip,
      device_id: opts.deviceId,
      contact: opts.contact ?? null,
    });
    if (insErr) {
      await db.auth.admin.deleteUser(data.user.id);
      continue;
    }
    return { login, password, status: active ? "active" : "pending", plan: opts.plan };
  }
  throw new Error("Não foi possível gerar o código, tente de novo.");
}

export async function siteCounts() {
  const db = await admin();
  const total = await db.from("listings").select("id", { count: "exact", head: true });
  const channels = await db.from("listings").select("id", { count: "exact", head: true }).eq("kind", "canal");
  return { total: total.count ?? 0, channels: channels.count ?? 0 };
}
