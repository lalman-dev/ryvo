import { describe, expect, it } from "vitest";
import { parsePrice, parseRegistration } from "@/lib/validation";

const ok = { name: " Ann ", email: " Ann@Example.COM ", password: "longenough" };

describe("parseRegistration", () => {
  it("trims and lowercases", () => {
    expect(parseRegistration(ok)).toEqual({
      ok: true,
      data: { name: "Ann", email: "ann@example.com", password: "longenough" },
    });
  });

  it.each([
    ["null body", null],
    ["missing name", { ...ok, name: " " }],
    ["non-string email", { ...ok, email: 5 }],
    ["bad email", { ...ok, email: "a@b" }],
    ["email with spaces", { ...ok, email: "a b@c.com" }],
    ["short password", { ...ok, password: "short" }],
    ["password over 72 bytes", { ...ok, password: "é".repeat(37) }],
    ["very long name", { ...ok, name: "n".repeat(81) }],
  ])("rejects %s", (_n, body) => {
    expect(parseRegistration(body).ok).toBe(false);
  });
});

describe("parsePrice", () => {
  it("accepts absent, empty and valid values", () => {
    expect(parsePrice(null)).toEqual({ ok: true });
    expect(parsePrice("")).toEqual({ ok: true });
    expect(parsePrice("250.5")).toEqual({ ok: true, value: 250.5 });
    expect(parsePrice("0")).toEqual({ ok: true, value: 0 });
  });

  it.each(["abc", "-1", "Infinity", "NaN"])("rejects %s", (v) => {
    expect(parsePrice(v).ok).toBe(false);
  });
});
