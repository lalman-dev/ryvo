const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export type Registration = { name: string; email: string; password: string };
type Parsed<T> = { ok: true; data: T } | { ok: false; error: string };

/** Validates untrusted registration input; never throws on odd types. */
export function parseRegistration(body: unknown): Parsed<Registration> {
  const { name, email, password } = (
    typeof body === "object" && body !== null ? body : {}
  ) as Record<string, unknown>;

  if (
    typeof name !== "string" || !name.trim() ||
    typeof email !== "string" || !email.trim() ||
    typeof password !== "string" || !password
  ) {
    return { ok: false, error: "All fields are required" };
  }
  if (name.trim().length > 80) return { ok: false, error: "Name is too long" };

  const normalised = email.trim().toLowerCase();
  if (normalised.length > 254 || !EMAIL_PATTERN.test(normalised)) {
    return { ok: false, error: "Enter a valid email address" };
  }
  if (password.length < 8) {
    return { ok: false, error: "Password must be at least 8 characters" };
  }
  // bcrypt silently ignores everything after 72 bytes.
  if (Buffer.byteLength(password, "utf8") > 72) {
    return { ok: false, error: "Password is too long (maximum 72 bytes)" };
  }
  return { ok: true, data: { name: name.trim(), email: normalised, password } };
}

/** Absent value is fine (no filter); present but not a non-negative number is not. */
export function parsePrice(
  value: string | null,
): { ok: true; value?: number } | { ok: false } {
  if (value === null || value === "") return { ok: true };
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? { ok: true, value: n } : { ok: false };
}
