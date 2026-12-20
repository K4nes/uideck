import {
  CollectionSchema,
  type Collection,
} from "@uideck/shared/collection";
import {
  ExtensionTokenRecordSchema,
  type ExtensionTokenRecord,
} from "@uideck/shared/capture";
import {
  UserProfileSchema,
  type UserProfile,
} from "@uideck/shared/identity";
import {
  EnrichmentMetaSchema,
  LibrarySchema,
  type Library,
} from "@uideck/shared/library";
import type { Tables } from "./database.types";

export const SCREENSHOTS_BUCKET = "screenshots" as const;

export type ScreenshotExtension = "png" | "jpg" | "webp";

export function mapProfileRow(row: Tables<"profiles">): UserProfile {
  return UserProfileSchema.parse({
    id: row.id,
    username: row.username,
    createdAt: row.created_at,
  });
}

export function mapLibraryRow(row: Tables<"libraries">): Library {
  const parsedMeta =
    row.enrichment_meta === null
      ? null
      : EnrichmentMetaSchema.parse(row.enrichment_meta);

  return LibrarySchema.parse({
    id: row.id,
    userId: row.user_id,
    url: row.url,
    domain: row.domain,
    name: row.name,
    screenshotUrl: row.screenshot_url,
    pricing: row.pricing,
    stack: row.stack,
    categories: row.categories,
    searchKeywords: row.search_keywords,
    personalNote: row.personal_note,
    enrichmentStatus: row.enrichment_status,
    enrichmentMeta: parsedMeta,
    createdAt: row.created_at,
  });
}

export function mapCollectionRow(row: Tables<"collections">): Collection {
  return CollectionSchema.parse({
    id: row.id,
    userId: row.user_id,
    name: row.name,
    slug: row.slug,
    isPublic: row.is_public,
    createdAt: row.created_at,
  });
}

export function mapExtensionTokenRow(
  row: Tables<"extension_tokens">,
): ExtensionTokenRecord {
  return ExtensionTokenRecordSchema.parse({
    id: row.id,
    userId: row.user_id,
    tokenHash: row.token_hash,
    label: row.label,
    scopes: row.scopes,
    lastUsedAt: row.last_used_at,
    revokedAt: row.revoked_at,
    createdAt: row.created_at,
  });
}

export function buildScreenshotObjectPath(
  userId: string,
  libraryId: string,
  ext: ScreenshotExtension = "png",
): string {
  const cleanUserId = userId.trim();
  const cleanLibraryId = libraryId.trim();
  if (!cleanUserId || !cleanLibraryId) {
    throw new Error("userId and libraryId are required for screenshot paths");
  }
  if (cleanUserId.includes("/") || cleanLibraryId.includes("/")) {
    throw new Error("Screenshot path segments must not contain slashes");
  }
  return `${cleanUserId}/${cleanLibraryId}.${ext}`;
}
