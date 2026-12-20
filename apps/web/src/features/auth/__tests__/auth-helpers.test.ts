import { describe, expect, it } from "vitest";
import {
  buildAuthCallbackUrl,
  DEFAULT_POST_LOGIN_PATH,
  formatCooldown,
  mapAuthErrorParam,
  parseInitialEmailParam,
  sanitizeNextPath,
} from "../auth-helpers";

describe("auth-helpers", () => {
  it("sanitizes next redirect paths and blocks open redirects", () => {
    expect(sanitizeNextPath(undefined)).toBe(DEFAULT_POST_LOGIN_PATH);
    expect(sanitizeNextPath("")).toBe(DEFAULT_POST_LOGIN_PATH);
    expect(sanitizeNextPath("/vault/collections")).toBe("/vault/collections");
    expect(sanitizeNextPath("https://evil.com")).toBe(DEFAULT_POST_LOGIN_PATH);
    expect(sanitizeNextPath("//evil.com/vault")).toBe(DEFAULT_POST_LOGIN_PATH);
    expect(sanitizeNextPath("/vault\\@evil.com")).toBe(DEFAULT_POST_LOGIN_PATH);
  });

  it("parses valid email handoff query param and ignores invalid values", () => {
    expect(parseInitialEmailParam("kanes@uideck.dev")).toBe("kanes@uideck.dev");
    expect(parseInitialEmailParam("not-an-email")).toBe("");
    expect(parseInitialEmailParam("")).toBe("");
    expect(parseInitialEmailParam(undefined)).toBe("");
  });

  it("formats resend cooldown with zero-padded seconds", () => {
    expect(formatCooldown(60)).toBe("1:00");
    expect(formatCooldown(42)).toBe("0:42");
    expect(formatCooldown(5)).toBe("0:05");
    expect(formatCooldown(0)).toBe("0:00");
    expect(formatCooldown(-3)).toBe("0:00");
  });

  it("builds clean /auth/callback redirect URLs", () => {
    expect(buildAuthCallbackUrl("http://localhost:3000")).toBe(
      "http://localhost:3000/auth/callback",
    );
    expect(buildAuthCallbackUrl("http://localhost:3000/", "/vault")).toBe(
      "http://localhost:3000/auth/callback",
    );
    expect(
      buildAuthCallbackUrl("https://uideck.app", "/vault/collections"),
    ).toBe("https://uideck.app/auth/callback?next=%2Fvault%2Fcollections");
    expect(buildAuthCallbackUrl("https://uideck.app", "//evil.com")).toBe(
      "https://uideck.app/auth/callback",
    );
  });

  it("maps auth error query codes to user-friendly messages", () => {
    expect(mapAuthErrorParam(null)).toBeNull();
    expect(mapAuthErrorParam("auth_callback_failed")).toContain("expired");
    expect(mapAuthErrorParam("unknown_error")).toContain("Could not complete");
  });
});
