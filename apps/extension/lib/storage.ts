export const DEFAULT_API_BASE_URL = "https://uideck.itsandika.my.id";

export const ALLOWED_ORIGINS = [
  "https://uideck.itsandika.my.id",
  "http://localhost:3000",
] as const;

const STORAGE_KEY = "uideck_connection";

export interface ExtensionConnection {
  token: string;
  apiBaseUrl: string;
}

export function normalizeAllowedApiBaseUrl(raw?: string | null): string {
  const candidate = raw?.trim();
  if (!candidate) return DEFAULT_API_BASE_URL;
  try {
    const origin = new URL(candidate).origin;
    if ((ALLOWED_ORIGINS as readonly string[]).includes(origin)) {
      return origin;
    }
  } catch {
    // Fall through to default production origin.
  }
  return DEFAULT_API_BASE_URL;
}

export async function getConnection(): Promise<ExtensionConnection | null> {
  const result = await chrome.storage.local.get(STORAGE_KEY);
  const raw = result[STORAGE_KEY] as Partial<ExtensionConnection> | undefined;
  if (!raw || typeof raw.token !== "string" || !raw.token.trim()) {
    return null;
  }
  return {
    token: raw.token.trim(),
    apiBaseUrl: normalizeAllowedApiBaseUrl(raw.apiBaseUrl),
  };
}

export async function saveConnection(
  conn: ExtensionConnection,
): Promise<ExtensionConnection> {
  const normalized: ExtensionConnection = {
    token: conn.token.trim(),
    apiBaseUrl: normalizeAllowedApiBaseUrl(conn.apiBaseUrl),
  };
  await chrome.storage.local.set({ [STORAGE_KEY]: normalized });
  return normalized;
}

export async function clearConnection(): Promise<void> {
  await chrome.storage.local.remove(STORAGE_KEY);
}
