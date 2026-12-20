import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import {
  ExtensionTokenSummarySchema,
  MintExtensionTokenInputSchema,
  MintedExtensionTokenSchema,
  type ExtensionTokenId,
  type ExtensionTokenRecord,
  type ExtensionTokenSummary,
  type MintedExtensionToken,
  type TokenScope,
} from "@uideck/shared";
import type { ServerSupabaseClient } from "@/lib/api-helpers";
import { mapExtensionTokenRow } from "@/lib/supabase/mappers";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const EXTENSION_TOKEN_PREFIX = "uideck_" as const;

const EXTENSION_TOKEN_SECRET_PATTERN = /^uideck_[A-Za-z0-9_-]{32,128}$/;
const BEARER_PATTERN = /^Bearer\s+(\S+)$/i;

export interface MintExtensionTokenParams {
  supabase: ServerSupabaseClient;
  userId: string;
  label: string;
  scopes?: readonly TokenScope[];
}

export type VerifyExtensionTokenErrorCode =
  | "missing_token"
  | "invalid_token"
  | "insufficient_scope"
  | "internal_error";

export type VerifyExtensionTokenResult =
  | {
      ok: true;
      userId: string;
      tokenId: ExtensionTokenId;
      label: string;
      scopes: TokenScope[];
    }
  | {
      ok: false;
      code: VerifyExtensionTokenErrorCode;
      status: 401 | 403 | 500;
      error: string;
    };

export function generateExtensionTokenSecret(): string {
  return `${EXTENSION_TOKEN_PREFIX}${randomBytes(32).toString("base64url")}`;
}

export function hashExtensionToken(plainTextToken: string): string {
  return createHash("sha256").update(plainTextToken, "utf8").digest("hex");
}

export function toExtensionTokenSummary(
  record: ExtensionTokenRecord,
): ExtensionTokenSummary {
  return ExtensionTokenSummarySchema.parse({
    id: record.id,
    userId: record.userId,
    label: record.label,
    scopes: record.scopes,
    lastUsedAt: record.lastUsedAt,
    revokedAt: record.revokedAt,
    createdAt: record.createdAt,
  });
}

export function extractBearerToken(request: Request): string | null {
  const header = request.headers.get("authorization");
  if (!header) return null;

  const match = BEARER_PATTERN.exec(header.trim());
  if (!match) return null;

  return match[1] ?? null;
}

export async function mintExtensionToken(
  params: MintExtensionTokenParams,
): Promise<MintedExtensionToken> {
  const { supabase, userId, label, scopes } = params;
  const parsed = MintExtensionTokenInputSchema.parse({
    label,
    ...(scopes !== undefined ? { scopes: [...scopes] } : {}),
  });

  const plainTextToken = generateExtensionTokenSecret();
  const tokenHash = hashExtensionToken(plainTextToken);

  const { data: row, error } = await supabase
    .from("extension_tokens")
    .insert({
      user_id: userId,
      token_hash: tokenHash,
      label: parsed.label,
      scopes: parsed.scopes,
    })
    .select("*")
    .single();

  if (error) {
    throw new Error(`Failed to mint extension token: ${error.message}`);
  }
  if (!row) {
    throw new Error("Failed to mint extension token: no row returned");
  }

  const token = toExtensionTokenSummary(mapExtensionTokenRow(row));

  return MintedExtensionTokenSchema.parse({
    token,
    plainTextToken: plainTextToken,
  });
}

export async function listExtensionTokens(
  supabase: ServerSupabaseClient,
  userId: string,
): Promise<ExtensionTokenSummary[]> {
  const { data, error } = await supabase
    .from("extension_tokens")
    .select("*")
    .eq("user_id", userId)
    .is("revoked_at", null)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to list extension tokens: ${error.message}`);
  }

  return (data ?? []).map((row) =>
    toExtensionTokenSummary(mapExtensionTokenRow(row)),
  );
}

export async function getExtensionTokenById(
  supabase: ServerSupabaseClient,
  userId: string,
  tokenId: string,
): Promise<ExtensionTokenSummary | null> {
  const { data: row, error } = await supabase
    .from("extension_tokens")
    .select("*")
    .eq("id", tokenId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to load extension token: ${error.message}`);
  }
  if (!row) return null;

  return toExtensionTokenSummary(mapExtensionTokenRow(row));
}

export async function revokeExtensionToken(
  supabase: ServerSupabaseClient,
  userId: string,
  tokenId: string,
): Promise<string | null> {
  const { data: deleted, error } = await supabase
    .from("extension_tokens")
    .delete()
    .eq("id", tokenId)
    .eq("user_id", userId)
    .select("id")
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to revoke extension token: ${error.message}`);
  }

  return deleted ? String(deleted.id) : null;
}

export async function verifyExtensionBearerToken(
  request: Request,
  requiredScopes: readonly TokenScope[] = [],
): Promise<VerifyExtensionTokenResult> {
  const plainTextToken = extractBearerToken(request);
  if (!plainTextToken) {
    return {
      ok: false,
      code: "missing_token",
      status: 401,
      error: "Missing Bearer token",
    };
  }

  if (!EXTENSION_TOKEN_SECRET_PATTERN.test(plainTextToken)) {
    return {
      ok: false,
      code: "invalid_token",
      status: 401,
      error: "Invalid extension token",
    };
  }

  const tokenHash = hashExtensionToken(plainTextToken);

  let admin: ReturnType<typeof createSupabaseAdminClient>;
  try {
    admin = createSupabaseAdminClient();
  } catch {
    return {
      ok: false,
      code: "internal_error",
      status: 500,
      error: "Extension token verification is unavailable",
    };
  }

  const { data: row, error } = await admin
    .from("extension_tokens")
    .select("*")
    .eq("token_hash", tokenHash)
    .is("revoked_at", null)
    .maybeSingle();

  if (error) {
    return {
      ok: false,
      code: "internal_error",
      status: 500,
      error: "Failed to verify extension token",
    };
  }
  if (!row) {
    return {
      ok: false,
      code: "invalid_token",
      status: 401,
      error: "Invalid or revoked extension token",
    };
  }

  const storedHash = Buffer.from(row.token_hash, "utf8");
  const candidateHash = Buffer.from(tokenHash, "utf8");
  if (
    storedHash.length !== candidateHash.length ||
    !timingSafeEqual(storedHash, candidateHash)
  ) {
    return {
      ok: false,
      code: "invalid_token",
      status: 401,
      error: "Invalid or revoked extension token",
    };
  }

  let record: ExtensionTokenRecord;
  try {
    record = mapExtensionTokenRow(row);
  } catch {
    return {
      ok: false,
      code: "invalid_token",
      status: 401,
      error: "Invalid extension token",
    };
  }

  const missingScope = requiredScopes.some(
    (scope) => !record.scopes.includes(scope),
  );
  if (missingScope) {
    return {
      ok: false,
      code: "insufficient_scope",
      status: 403,
      error: "Extension token lacks required scope",
    };
  }

  try {
    await admin
      .from("extension_tokens")
      .update({ last_used_at: new Date().toISOString() })
      .eq("id", record.id)
      .is("revoked_at", null);
  } catch {
    // Touch failure must not drop an otherwise valid capture request.
  }

  return {
    ok: true,
    userId: record.userId,
    tokenId: record.id,
    label: record.label,
    scopes: record.scopes,
  };
}
