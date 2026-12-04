import { describe, it, expect } from "vitest";
import {
  CATEGORIES,
  OWNER_PLANS,
  PLAN_RULES,
  PUBLIC_VIP_PLANS,
  canCreateGroup,
  canRedeem,
  formatReleaseCode,
  groupLimit,
  isVipActive,
  linkPlatform,
  planGrant,
  showsAsVip,
} from "../lib/plans";

const future = new Date(Date.now() + 86400000 * 5).toISOString();
const past = new Date(Date.now() - 1000).toISOString();
const normal = { plan: "normal", status: "active", expires_at: null, banned: false };
const vip = { plan: "mensal", status: "active", expires_at: future, banned: false };
const expired = { ...vip, expires_at: past };

describe("plan rules", () => {
  it("NORMAL places only 1 group and never expires", () => {
    expect(canCreateGroup(normal, 0)).toBe(true);
    expect(canCreateGroup(normal, 1)).toBe(false);
    expect(PLAN_RULES.normal.days).toBeNull();
  });
  it("VIP places as many groups as it wants", () => {
    expect(groupLimit(vip)).toBeNull();
    expect(canCreateGroup(vip, 250)).toBe(true);
  });
  it("every group of an active VIP is highlighted; NORMAL groups never are", () => {
    expect(showsAsVip(vip, false)).toBe(true);
    expect(showsAsVip(normal, true)).toBe(false);
  });
  it("expired VIP keeps its groups without highlight and is back to the 1-group limit", () => {
    expect(isVipActive(expired)).toBe(false);
    expect(showsAsVip(expired, true)).toBe(false);
    expect(canCreateGroup(expired, 3)).toBe(false);
  });
  it("VIP still waiting for payment counts as NORMAL", () => {
    expect(canCreateGroup({ ...vip, status: "pending" }, 1)).toBe(false);
  });
  it("a banned account cannot place groups", () => {
    expect(canCreateGroup({ ...normal, banned: true }, 0)).toBe(false);
  });
  it("infinito is never offered to customers and never expires", () => {
    expect(PUBLIC_VIP_PLANS as readonly string[]).not.toContain("infinito");
    expect(isVipActive({ plan: "infinito", status: "active", expires_at: null })).toBe(true);
  });
  it("no channel plan is offered anywhere", () => {
    expect([...PUBLIC_VIP_PLANS, ...OWNER_PLANS].some((p) => p.includes("canal"))).toBe(false);
  });
  it("categories are the agreed list, with the adult one written only as +DEZOITO", () => {
    expect([...CATEGORIES]).toEqual(["JOGOS", "MÚSICA", "RESENHA", "FUTEBOL", "FILMES", "MEMES", "+DEZOITO", "OUTROS"]);
  });
  it("tags a link as WhatsApp or Telegram", () => {
    expect(linkPlatform("https://chat.whatsapp.com/AbC123")).toBe("whatsapp");
    expect(linkPlatform("https://t.me/meugrupo")).toBe("telegram");
    expect(linkPlatform("https://example.com/whatsapp.com")).toBeNull();
  });
  it("release code looks like REF-XXXX-XXXX", () => {
    expect(formatReleaseCode("7K2M9Q4Z")).toBe("REF-7K2M-9Q4Z");
  });
  it("only an ATIVO release code works; USADO and CANCELADO never do", () => {
    expect(canRedeem("active")).toBe(true);
    expect(canRedeem("used")).toBe(false);
    expect(canRedeem("cancelled")).toBe(false);
  });
  it("a MENSAL code gives 30 days and an INFINITO code never expires", () => {
    const now = new Date("2026-12-01T12:00:00Z");
    expect(planGrant("mensal", now).expires_at).toBe("2026-12-31T12:00:00.000Z");
    expect(planGrant("infinito", now).expires_at).toBeNull();
    expect(planGrant("mensal", now).status).toBe("active");
  });
});
