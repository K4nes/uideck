export const TOKEN_SCOPES = ["capture:write", "collections:read"] as const;

export const DEFAULT_EXTENSION_TOKEN_SCOPES = [
  "capture:write",
  "collections:read",
] as const;

export const CAPTURE_SOURCES = [
  "extension",
  "web_add_url",
  "refresh_snapshot",
] as const;

export const SCREENSHOT_VIEWPORT = { width: 1440, height: 900 } as const;
