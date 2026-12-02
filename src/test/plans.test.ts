import { describe, it, expect } from "vitest";
import { canCreate, canRedeem, formatReleaseCode, isVipActive, planGrant, PLAN_RULES, PUBLIC_VIP_PLANS } from "../lib/plans";

const base = { groups_used: 0, channels_used: 0, banned: false };
const future = new Date(Date.now() + 86400000 * 5).toISOString();
const past = new Date(Date.now() - 1000).toISOString();

describe("plan rules", () => {
  it("monthly gives 6 groups with 2 VIP; 2 months gives 7 with 2; weekly 1 with 1", () => {
    expect([PLAN_RULES.mensal.groups, PLAN_RULES.mensal.vip]).toEqual([6, 2]);
    expect([PLAN_RULES.bimestral.groups, PLAN_RULES.bimestral.vip]).toEqual([7, 2]);
    expect([PLAN_RULES.semanal.groups, PLAN_RULES.semanal.vip]).toEqual([1, 1]);
  });
  it("normal allows 1 group + 1 channel and no VIP", () => {
    expect([PLAN_RULES.normal.groups, PLAN_RULES.normal.channels, PLAN_RULES.normal.vip]).toEqual([1, 1, 0]);
  });
  it("infinito is never offered to customers", () => {
    expect(PUBLIC_VIP_PLANS as readonly string[]).not.toContain("infinito");
  });
  it("pending VIP cannot create", () => {
    const a = { ...base, plan: "mensal", status: "pending", expires_at: null, groups_limit: 6, channels_limit: 0 };
    expect(canCreate(a, "grupo")).toBe(false);
  });
  it("expired VIP loses VIP and cannot create new groups", () => {
    const a = { ...base, plan: "mensal", status: "active", expires_at: past, groups_limit: 6, channels_limit: 0 };
    expect(isVipActive(a)).toBe(false);
    expect(canCreate(a, "grupo")).toBe(false);
  });
  it("active VIP creates until the limit is used", () => {
    const a = { ...base, plan: "mensal", status: "active", expires_at: future, groups_limit: 6, channels_limit: 0 };
    expect(canCreate(a, "grupo")).toBe(true);
    expect(canCreate({ ...a, groups_used: 6 }, "grupo")).toBe(false);
  });
  it("infinito never expires", () => {
    expect(isVipActive({ plan: "infinito", status: "active", expires_at: null })).toBe(true);
  });
  it("normal code ends after its group is used", () => {
    const a = { ...base, plan: "normal", status: "active", expires_at: null, groups_limit: 1, channels_limit: 1 };
    expect(canCreate({ ...a, groups_used: 1 }, "grupo")).toBe(false);
    expect(canCreate({ ...a, groups_used: 1 }, "canal")).toBe(true);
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
