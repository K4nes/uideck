import { LoginEmailHandoffQuerySchema } from "@uideck/shared/identity";

export const DEFAULT_POST_LOGIN_PATH = "/vault";
export const RESEND_COOLDOWN_SECONDS = 60;

export function sanitizeNextPath(rawNext: string | null | undefined): string {
  if (!rawNext) return DEFAULT_POST_LOGIN_PATH;
  const trimmed = rawNext.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\")) {
    return DEFAULT_POST_LOGIN_PATH;
  }
  return trimmed;
}

export function parseInitialEmailParam(rawEmail: string | null | undefined): string {
  if (!rawEmail) return "";
  const parsed = LoginEmailHandoffQuerySchema.safeParse({ email: rawEmail });
  return parsed.success && parsed.data.email ? parsed.data.email : "";
}

export function formatCooldown(seconds: number): string {
  const clamped = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export function buildAuthCallbackUrl(origin: string, nextPath?: string | null): string {
  const base = origin.replace(/\/+$/, "");
  const safeNext = sanitizeNextPath(nextPath);
  const url = new URL("/auth/callback", `${base}/`);
  if (safeNext !== DEFAULT_POST_LOGIN_PATH) {
    url.searchParams.set("next", safeNext);
  }
  return url.toString();
}

export function mapAuthErrorParam(errorCode: string | null | undefined): string | null {
  if (!errorCode) return null;
  switch (errorCode) {
    case "auth_callback_failed":
    case "access_denied":
      return "That sign-in link expired or was cancelled. Please try again.";
    default:
      return "Could not complete sign-in. Please try again.";
  }
}
