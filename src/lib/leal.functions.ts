import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  admin,
  createAccount,
  createEmailAccount,
  createReleaseCode,
  ensureOwner,
  isBlocked,
  ownerCodeMatches,
  recoveryCodeMatches,
  requestIp,
  siteCounts,
} from "./leal.server";
import { newPasswordError } from "./owner";
import {
  CATEGORIES,
  INVALID_RELEASE_CODE,
  OWNER_PLANS,
  PLAN_RULES,
  REPORTS_TO_PAUSE,
  REPORT_REASONS,
  SITE_LIMIT,
  VIP_MORE,
  canCreateGroup,
  canRedeem,
  groupLimit,
  isPlanId,
  isVipActive,
  normalizeReleaseCode,
  planGrant,
  showsAsVip,
} from "./plans";

const photoSchema = z
  .string()
  .max(600_000)
  .refine((s) => s.startsWith("data:image/"), "Foto inválida")
  .optional();

export interface PublicListing {
  id: string;
  name: string;
  category: string;
  link: string;
  photo_url: string | null;
  vip: boolean;
  views: number;
  joins: number;
}

// ---------- public ----------

export const getPublicConfig = createServerFn({ method: "GET" }).handler(async () => {
  const db = await admin();
  const { data } = await db.from("settings").select("value").eq("key", "verification").maybeSingle();
  const counts = await siteCounts();
  return { verification: (data?.value ?? "on") === "on", full: counts.total >= SITE_LIMIT };
});

export const listListings = createServerFn({ method: "GET" })
  .inputValidator((d) =>
z.object({ category: z.string().max(40), q: z.string().max(80) }).parse(d),
  )
  .handler(async ({ data }): Promise<PublicListing[]> => {
    const db = await admin();
    let query = db
      .from("listings")
      .select("id, kind, name, category, link, photo_url, is_vip, views, joins, owner_id, created_at")
      .eq("status", "active")
      .eq("kind", "grupo")
      .order("created_at", { ascending: false })
      .limit(300);
    if (data.category && data.category !== "TODOS") query = query.eq("category", data.category);
    if (data.q.trim()) query = query.ilike("name", `%${data.q.trim().replace(/[%_]/g, "")}%`);
    const { data: rows } = await query;
    const list = rows ?? [];
    const ownerIds = [...new Set(list.map((r) => r.owner_id))];
    const owners = new Map<string, { plan: string; status: string; expires_at: string | null; banned: boolean }>();
    if (ownerIds.length) {
      const { data: accs } = await db
        .from("accounts")
        .select("user_id, plan, status, expires_at, banned")
        .in("user_id", ownerIds);
      for (const a of accs ?? []) owners.set(a.user_id, a);
    }
    const vipOf = (r: { owner_id: string; is_vip: boolean }) => {
      const owner = owners.get(r.owner_id);
      return !!owner && showsAsVip(owner, r.is_vip);
    };
    return list
      .map((r) => ({
        id: r.id,
        name: r.name,
        category: r.category,
        link: r.link,
        photo_url: r.photo_url,
        vip: vipOf(r),
        views: r.views,
        joins: r.joins,
      }))
      .sort((a, b) => Number(b.vip) - Number(a.vip));
  });

export const trackViews = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ ids: z.array(z.string().uuid()).max(300) }).parse(d))
  .handler(async ({ data }) => {
    if (!data.ids.length) return { ok: true };
    const db = await admin();
    await db.rpc("increment_views", { _ids: data.ids });
    return { ok: true };
  });

export const trackJoin = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    const db = await admin();
    await db.rpc("increment_joins", { _id: data.id });
    return { ok: true };
  });

export const checkAccess = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ deviceId: z.string().max(80) }).parse(d))
  .handler(async ({ data }) => ({ blocked: await isBlocked(requestIp(), data.deviceId) }));

export const reportListing = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        id: z.string().uuid(),
        reason: z.enum(REPORT_REASONS),
        details: z.string().max(1000),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const db = await admin();
    const ip = requestIp();
    if (ip) {
      const { count } = await db
        .from("reports")
        .select("id", { count: "exact", head: true })
        .eq("listing_id", data.id)
        .eq("ip", ip);
      if ((count ?? 0) > 0) return { ok: true, already: true };
    }
    await db.from("reports").insert({ listing_id: data.id, reason: data.reason, details: data.details || null, ip });
    const { count } = await db
      .from("reports")
      .select("id", { count: "exact", head: true })
      .eq("listing_id", data.id)
      .eq("resolved", false);
    const reports = count ?? 0;
    await db
      .from("listings")
      .update({ report_count: reports, ...(reports >= REPORTS_TO_PAUSE ? { status: "paused" } : {}) })
      .eq("id", data.id)
      .eq("status", "active");
    return { ok: true, already: false };
  });

export const joinWaitlist = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ contact: z.string().trim().min(3).max(80) }).parse(d))
  .handler(async ({ data }) => {
    const db = await admin();
    await db.from("waitlist").insert({ contact: data.contact });
    return { ok: true };
  });

// ---------- signed-in user ----------

export const getMe = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ deviceId: z.string().max(80) }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin();
    const ip = requestIp();
    const { data: role } = await db
      .from("user_roles")
      .select("id")
      .eq("user_id", context.userId)
      .eq("role", "admin")
      .maybeSingle();
    const { data: found } = await db.from("accounts").select("*").eq("user_id", context.userId).maybeSingle();
    let acc = found;
    if (!acc) {
      // The owner signs in only for the panel and never gets a customer account.
      if (role) return { account: null, isOwner: true, listings: [], support: [], codes: [] };
      if (await isBlocked(ip, data.deviceId)) return { banned: true as const };
      acc = await createEmailAccount(context.userId, ip, data.deviceId);
      if (!acc) return { account: null, isOwner: false, listings: [], support: [], codes: [] };
    }
    if (acc.banned || (!role && (await isBlocked(ip, data.deviceId)))) {
      return { banned: true as const };
    }
    await db.from("accounts").update({ ip, device_id: data.deviceId }).eq("user_id", context.userId);
    const { data: listings } = await db
      .from("listings")
      .select("id, name, category, link, photo_url, is_vip, views, joins, status, created_at")
      .eq("owner_id", context.userId)
      .eq("kind", "grupo")
      .order("created_at", { ascending: false });
    const { data: support } = await db
      .from("support_messages")
      .select("id, body, image_url, reply, replied_at, created_at")
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false });
    const { data: codes } = await db
      .from("release_codes")
      .select("id, code, plan, used_at, plan_expires_at")
      .eq("used_by", context.userId)
      .order("used_at", { ascending: false });
    const vipActive = isVipActive(acc);
    const groupCount = (listings ?? []).length;
    // infinito is shown to the customer only as VIP
    const label = (plan: string) => (isPlanId(plan) ? PLAN_RULES[plan].label : plan.toUpperCase());
    return {
      account: {
        login: acc.login,
        plan: label(acc.plan),
        isInfinite: acc.plan === "infinito",
        rawPlanIsNormal: acc.plan === "normal",
        status: acc.status,
        vipActive,
        groupCount,
        groupLimit: groupLimit(acc),
        purchased_at: acc.purchased_at,
        expires_at: acc.plan === "infinito" ? null : acc.expires_at,
        canGroup: canCreateGroup(acc, groupCount),
      },
      isOwner: !!role,
      listings: (listings ?? []).map((l) => ({ ...l, is_vip: showsAsVip(acc, l.is_vip) })),
      support: support ?? [],
      codes: (codes ?? []).map((c) => ({
        id: c.id,
        code: c.code,
        plan: label(c.plan),
        used_at: c.used_at,
        // A code for the secret plan shows no end date, like the plan itself.
        expires_at: c.plan === "infinito" ? null : c.plan_expires_at,
        forever: c.plan === "infinito",
      })),
    };
  });

export const createListing = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        name: z.string().trim().min(2).max(80),
        category: z.enum(CATEGORIES),
        link: z.string().trim().url().max(300),
        photo: photoSchema,
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const db = await admin();
    const { data: acc } = await db.from("accounts").select("*").eq("user_id", context.userId).maybeSingle();
    if (!acc || acc.banned) return { error: "Seu acesso foi bloqueado" };
    const { count } = await db
      .from("listings")
      .select("id", { count: "exact", head: true })
      .eq("owner_id", context.userId)
      .eq("kind", "grupo");
    if (!canCreateGroup(acc, count ?? 0)) return { error: VIP_MORE };
    const counts = await siteCounts();
    if (counts.total >= SITE_LIMIT) return { error: "Vagas esgotadas, entre na lista de espera" };
    const { error } = await db.from("listings").insert({
      owner_id: context.userId,
      kind: "grupo",
      name: data.name,
      category: data.category,
      link: data.link,
      photo_url: data.photo ?? null,
      is_vip: isVipActive(acc),
    });
    if (error) return { error: "Não foi possível salvar." };
    await db.from("accounts").update({ groups_used: acc.groups_used + 1 }).eq("user_id", context.userId);
    return { ok: true };
  });

export const updatePhoto = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid(), photo: z.string().max(600_000) }).parse(d))
  .handler(async ({ data, context }) => {
    if (!data.photo.startsWith("data:image/")) return { error: "Foto inválida" };
    const db = await admin();
    await db.from("listings").update({ photo_url: data.photo }).eq("id", data.id).eq("owner_id", context.userId);
    return { ok: true };
  });

export const sendSupport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ body: z.string().trim().min(1).max(2000), image: photoSchema }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin();
    const { data: acc } = await db.from("accounts").select("login, banned").eq("user_id", context.userId).maybeSingle();
    if (!acc || acc.banned) return { error: "Seu acesso foi bloqueado" };
    await db
      .from("support_messages")
      .insert({ user_id: context.userId, login: acc.login, body: data.body, image_url: data.image ?? null });
    return { ok: true };
  });

/** A signed-in customer types a one-time release code; an ATIVO code releases its plan and becomes USADO. */
export const redeemReleaseCode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ code: z.string().max(40) }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin();
    const { data: acc } = await db.from("accounts").select("login, banned").eq("user_id", context.userId).maybeSingle();
    if (!acc || acc.banned) return { error: "Seu acesso foi bloqueado" };
    const code = normalizeReleaseCode(data.code);
    const { data: row } = await db.from("release_codes").select("id, plan, status").eq("code", code).maybeSingle();
    if (!row || !canRedeem(row.status) || !isPlanId(row.plan)) return { error: INVALID_RELEASE_CODE };
    const grant = planGrant(row.plan);
    // The status filter makes the claim atomic: of two people typing the same code, only one gets a row back.
    const { data: claimed } = await db
      .from("release_codes")
      .update({
        status: "used",
        used_by: context.userId,
        used_login: acc.login,
        used_at: grant.purchased_at,
        plan_expires_at: grant.expires_at,
      })
      .eq("id", row.id)
      .eq("status", "active")
      .select("id");
    if (!claimed?.length) return { error: INVALID_RELEASE_CODE };
    const { error } = await db.from("accounts").update(grant).eq("user_id", context.userId);
    if (error) {
      await db
        .from("release_codes")
        .update({ status: "active", used_by: null, used_login: null, used_at: null, plan_expires_at: null })
        .eq("id", row.id);
      return { error: "Não foi possível liberar agora. Tente de novo." };
    }
    // Existing groups lose old VIP marks; the new plan's VIP slots start fresh.
    await db.from("listings").update({ is_vip: false }).eq("owner_id", context.userId);
    return { ok: true };
  });

// ---------- owner sign-in ----------

const newPassword = z
  .object({ password: z.string().max(200), confirm: z.string().max(200) })
  .refine((d) => newPasswordError(d.password, d.confirm) === null, "Senha inválida");

const PASSWORD_FAILED = "Não foi possível trocar a senha. Tente uma senha mais forte.";

/** Checks the owner code and makes sure the owner account exists; the password is checked by sign-in. */
export const ownerPrepare = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ code: z.string().max(80) }).parse(d))
  .handler(async ({ data }) => {
    if (!ownerCodeMatches(data.code)) return { ok: false };
    return { ok: (await ensureOwner()) !== null };
  });

export const ownerCheckRecovery = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ recovery: z.string().max(80) }).parse(d))
  .handler(async ({ data }) => ({ ok: recoveryCodeMatches(data.recovery) }));

export const ownerRecover = createServerFn({ method: "POST" })
  .inputValidator((d) => newPassword.and(z.object({ recovery: z.string().max(80) })).parse(d))
  .handler(async ({ data }) => {
    if (!recoveryCodeMatches(data.recovery)) return { error: "Código de recuperação incorreto" };
    const id = await ensureOwner(data.password);
    if (!id) return { error: PASSWORD_FAILED };
    const db = await admin();
    const { error } = await db.auth.admin.updateUserById(id, { password: data.password });
    if (error) return { error: PASSWORD_FAILED };
    return { ok: true };
  });

export const ownerChangePassword = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => newPassword.parse(d))
  .handler(async ({ data, context }) => {
    const db = await assertOwner(context.userId);
    const { error } = await db.auth.admin.updateUserById(context.userId, { password: data.password });
    if (error) return { error: PASSWORD_FAILED };
    return { ok: true };
  });

// ---------- owner ----------

async function assertOwner(userId: string) {
  const db = await admin();
  const { data } = await db.from("user_roles").select("id").eq("user_id", userId).eq("role", "admin").maybeSingle();
  if (!data) throw new Error("Acesso negado");
  return db;
}

export const ownerOverview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ q: z.string().max(40) }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await assertOwner(context.userId);
    let users = db
      .from("accounts")
      .select("user_id, login, plan, status, expires_at, purchased_at, banned, contact, created_at")
      .order("created_at", { ascending: false })
      .limit(100);
    if (data.q.trim()) users = users.ilike("login", `%${data.q.trim().replace(/[%_]/g, "")}%`);
    const [u, l, r, b, s, set, counts, wl, rc] = await Promise.all([
      users,
      db
        .from("listings")
        .select("id, owner_id, name, category, link, is_vip, status, report_count, views, joins, created_at")
        .eq("kind", "grupo")
        .order("created_at", { ascending: false })
        .limit(300),
      db.from("reports").select("id, listing_id, reason, details, created_at").eq("resolved", false).order("created_at", { ascending: false }),
      db.from("bans").select("*").order("created_at", { ascending: false }),
      db.from("support_messages").select("*").order("created_at", { ascending: false }).limit(200),
      db.from("settings").select("value").eq("key", "verification").maybeSingle(),
      siteCounts(),
      db.from("waitlist").select("id", { count: "exact", head: true }),
      db
        .from("release_codes")
        .select("id, code, plan, status, used_login, used_at, plan_expires_at, created_at")
        .order("created_at", { ascending: false })
        .limit(300),
    ]);
    const logins = new Map<string, string>();
    const { data: allAcc } = await db.from("accounts").select("user_id, login");
    for (const a of allAcc ?? []) logins.set(a.user_id, a.login);
    return {
      users: u.data ?? [],
      listings: (l.data ?? []).map((x) => ({ ...x, owner_login: logins.get(x.owner_id) ?? "?" })),
      reports: r.data ?? [],
      bans: b.data ?? [],
      support: s.data ?? [],
      codes: rc.data ?? [],
      verification: (set.data?.value ?? "on") === "on",
      counts: { ...counts, siteLimit: SITE_LIMIT, waitlist: wl.count ?? 0 },
    };
  });

export const ownerGenerate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
z.object({ plan: z.enum(["normal", ...OWNER_PLANS]), contact: z.string().max(80).optional() }).parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertOwner(context.userId);
    return createAccount({
      plan: data.plan,
      activate: true,
      ip: "",
      deviceId: "",
      ...(data.contact ? { contact: data.contact } : {}),
    });
  });

export const ownerCreateReleaseCode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ plan: z.enum(OWNER_PLANS) }).parse(d))
  .handler(async ({ data, context }) => {
    await assertOwner(context.userId);
    return createReleaseCode(data.plan);
  });

/** Cancel only touches ATIVO codes; there is no way to turn a USADO or CANCELADO code back on. */
export const ownerReleaseCodeAction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid(), action: z.enum(["cancel", "delete"]) }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await assertOwner(context.userId);
    if (data.action === "delete") await db.from("release_codes").delete().eq("id", data.id);
    else await db.from("release_codes").update({ status: "cancelled" }).eq("id", data.id).eq("status", "active");
    return { ok: true };
  });

export const ownerSetPlan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ userId: z.string().uuid(), plan: z.enum(OWNER_PLANS) }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await assertOwner(context.userId);
    await db.from("accounts").update(planGrant(data.plan)).eq("user_id", data.userId);
    // Existing groups lose old VIP marks; the new plan's VIP slots start fresh.
    await db.from("listings").update({ is_vip: false }).eq("owner_id", data.userId);
    return { ok: true };
  });

export const ownerListingAction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid(), action: z.enum(["delete", "approve", "ban"]) }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await assertOwner(context.userId);
    if (data.action === "delete") {
      await db.from("listings").delete().eq("id", data.id);
      return { ok: true };
    }
    if (data.action === "approve") {
      await db.from("reports").update({ resolved: true }).eq("listing_id", data.id);
      await db.from("listings").update({ status: "active", report_count: 0 }).eq("id", data.id);
      return { ok: true };
    }
    const { data: listing } = await db.from("listings").select("owner_id").eq("id", data.id).maybeSingle();
    if (!listing) return { ok: true };
    const { data: acc } = await db.from("accounts").select("login, ip, device_id").eq("user_id", listing.owner_id).maybeSingle();
    await db.from("reports").update({ resolved: true }).eq("listing_id", data.id);
    await db.from("listings").update({ status: "banned" }).eq("owner_id", listing.owner_id);
    await db.from("accounts").update({ banned: true }).eq("user_id", listing.owner_id);
    await db.from("bans").insert({
      user_id: listing.owner_id,
      login: acc?.login ?? null,
      ip: acc?.ip || null,
      device_id: acc?.device_id || null,
      reason: "Denúncia",
    });
    return { ok: true };
  });

export const ownerUnban = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ banId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await assertOwner(context.userId);
    const { data: ban } = await db.from("bans").select("user_id").eq("id", data.banId).maybeSingle();
    if (ban?.user_id) {
      await db.from("accounts").update({ banned: false }).eq("user_id", ban.user_id);
      await db.from("listings").update({ status: "active", report_count: 0 }).eq("owner_id", ban.user_id).eq("status", "banned");
    }
    await db.from("bans").delete().eq("id", data.banId);
    return { ok: true };
  });

export const ownerReply = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid(), reply: z.string().trim().min(1).max(2000) }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await assertOwner(context.userId);
    await db.from("support_messages").update({ reply: data.reply, replied_at: new Date().toISOString() }).eq("id", data.id);
    return { ok: true };
  });

export const ownerSetVerification = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ on: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await assertOwner(context.userId);
    await db.from("settings").upsert({ key: "verification", value: data.on ? "on" : "off" });
    return { ok: true };
  });
