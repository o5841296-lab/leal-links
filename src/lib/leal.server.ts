import { getRequestIP } from "@tanstack/react-start/server";
import { PLAN_RULES, RELEASE_CODE_ALPHABET, formatReleaseCode, type PlanId } from "./plans";
import { ownerEmail } from "./owner";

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
      groups_limit: rule.groups ?? 0,
      channels_limit: rule.channels,
      vip_limit: rule.vip ?? 0,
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

/**
 * First visit of someone who signed up with Google or e-mail + password: gives them a NORMAL account.
 * The account's login is their e-mail.
 */
export async function createEmailAccount(userId: string, ip: string, deviceId: string) {
  const db = await admin();
  const { data } = await db.auth.admin.getUserById(userId);
  const email = data.user?.email?.toLowerCase();
  if (!email) return null;
  await db.from("accounts").insert({
    user_id: userId,
    login: email,
    plan: "normal",
    status: "active",
    groups_limit: 1,
    channels_limit: 0,
    vip_limit: 0,
    ip,
    device_id: deviceId,
  });
  // Read back instead of trusting the insert: two tabs opening at once both land on the same row.
  const { data: acc } = await db.from("accounts").select("*").eq("user_id", userId).maybeSingle();
  return acc;
}

/** Creates a unique one-time release code worth the chosen plan. */
export async function createReleaseCode(plan: PlanId) {
  const db = await admin();
  for (let attempt = 0; attempt < 8; attempt++) {
    let chars = "";
    for (let i = 0; i < 8; i++) chars += pick(RELEASE_CODE_ALPHABET);
    const code = formatReleaseCode(chars);
    const { error } = await db.from("release_codes").insert({ code, plan });
    if (!error) return { code, plan };
  }
  throw new Error("Não foi possível gerar o código, tente de novo.");
}

export async function siteCounts() {
  const db = await admin();
  const total = await db.from("listings").select("id", { count: "exact", head: true }).eq("kind", "grupo");
  return { total: total.count ?? 0 };
}

// ---------- owner sign-in ----------

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function secretMatches(name: string, typed: string): boolean {
  const real = process.env[name];
  return !!real && safeEqual(typed.trim().toUpperCase(), real.trim().toUpperCase());
}

export const ownerCodeMatches = (typed: string) => secretMatches("OWNER_CODE", typed);
export const recoveryCodeMatches = (typed: string) => secretMatches("OWNER_RECOVERY_CODE", typed);

/**
 * Makes sure the single owner account exists and is the only admin.
 * Returns its user id, or null when the owner secrets are not configured.
 */
export async function ensureOwner(newPassword?: string): Promise<string | null> {
  const code = process.env["OWNER_CODE"];
  if (!code) return null;
  const db = await admin();
  const { data: saved } = await db.from("settings").select("value").eq("key", "owner_user_id").maybeSingle();
  let id: string | null = saved?.value ?? null;
  if (!id) {
    const email = ownerEmail(code);
    const password = newPassword ?? process.env["OWNER_INITIAL_PASSWORD"];
    if (!password) return null;
    const { data } = await db.auth.admin.createUser({ email, password, email_confirm: true });
    id = data.user?.id ?? null;
    for (let page = 1; !id && page <= 20; page++) {
      const { data: list } = await db.auth.admin.listUsers({ page, perPage: 200 });
      const users = list?.users ?? [];
      id = users.find((u) => u.email === email)?.id ?? null;
      if (users.length < 200) break;
    }
    if (!id) return null;
    await db.from("settings").upsert({ key: "owner_user_id", value: id });
  }
  await db.from("user_roles").delete().eq("role", "admin").neq("user_id", id);
  const { data: role } = await db.from("user_roles").select("id").eq("user_id", id).eq("role", "admin").maybeSingle();
  if (!role) await db.from("user_roles").insert({ user_id: id, role: "admin" });
  return id;
}
