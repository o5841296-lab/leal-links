/** The owner's sign-in email is derived from the owner code, so only someone who knows the code can reach it. */
export function ownerEmail(code: string): string {
  return `${code.trim().toLowerCase().replace(/[^a-z0-9-]/g, "")}@lealinks.app`;
}

/** Returns the problem with a new password, or null when it can be saved. */
export function newPasswordError(password: string, confirm: string): string | null {
  if (password.length < 6) return "A senha precisa ter pelo menos 6 caracteres";
  if (password.length > 72) return "A senha é longa demais";
  if (password !== confirm) return "As duas senhas precisam ser iguais";
  return null;
}
