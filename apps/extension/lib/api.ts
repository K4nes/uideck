import type { CapturePayload, Collection } from "@uideck/shared";
import type { ExtensionConnection } from "./storage";

export interface ExtensionCategory {
  id: string;
  name: string;
  createdAt: string;
}

export interface ExtensionOptionsResult {
  collections: Collection[];
  categories: ExtensionCategory[];
}

export class ExtensionApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ExtensionApiError";
    this.status = status;
  }
}

export async function fetchExtensionOptions(
  conn: ExtensionConnection,
): Promise<ExtensionOptionsResult> {
  const res = await fetch(`${conn.apiBaseUrl}/api/extension/collections`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${conn.token}`,
      Accept: "application/json",
    },
    cache: "no-store",
  });

  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as {
      error?: string;
    } | null;
    throw new ExtensionApiError(
      body?.error ||
        (res.status === 401
          ? "Token is invalid or revoked. Reconnect from UIDeck."
          : "Failed to load collections and categories."),
      res.status,
    );
  }

  const data = (await res.json()) as {
    collections?: Collection[];
    categories?: ExtensionCategory[];
  };

  return {
    collections: data.collections ?? [],
    categories: data.categories ?? [],
  };
}

export async function captureLibrary(
  conn: ExtensionConnection,
  payload: CapturePayload,
): Promise<{ libraryId?: string; created?: boolean }> {
  const res = await fetch(`${conn.apiBaseUrl}/api/capture`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${conn.token}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as {
      error?: string;
    } | null;
    throw new ExtensionApiError(
      body?.error || "Failed to save library to UIDeck.",
      res.status,
    );
  }

  const data = (await res.json()) as {
    library?: { id?: string };
    created?: boolean;
  };

  return {
    libraryId: data.library?.id,
    created: data.created,
  };
}
