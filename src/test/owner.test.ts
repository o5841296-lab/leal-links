import { describe, it, expect } from "vitest";
import { newPasswordError, ownerEmail } from "../lib/owner";

describe("owner password change", () => {
  it("only accepts a new password when both fields are equal", () => {
    expect(newPasswordError("abc12345", "abc12345")).toBeNull();
    expect(newPasswordError("abc12345", "abc12346")).toBe("As duas senhas precisam ser iguais");
    expect(newPasswordError("abc12345", "")).not.toBeNull();
  });
  it("owner email keeps the dashes, so a customer login can never produce it", () => {
    const customer = (login: string) => `${login.trim().toLowerCase().replace(/[^a-z0-9]/g, "")}@lealinks.app`;
    expect(ownerEmail(" AB-CD-12 ")).toBe("ab-cd-12@lealinks.app");
    expect(customer("AB-CD-12")).not.toBe(ownerEmail("AB-CD-12"));
  });
});
