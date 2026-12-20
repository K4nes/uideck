import {
  CapturePayloadSchema,
  EnrichmentMetaSchema,
  UuidSchema,
  extractDomainName,
  normalizeLibraryUrl,
  type LibraryWithCollections,
} from "@uideck/shared";
import { z } from "zod";
import { toLibraryWithCollections } from "@/lib/api-helpers";
import { isPublicHttpUrl } from "@/lib/screenshot";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { TablesInsert } from "@/lib/supabase/database.types";
import {
  SCREENSHOTS_BUCKET,
  buildScreenshotObjectPath,
  type ScreenshotExtension,
} from "@/lib/supabase/mappers";
import { inferLibraryTitleFromDomain } from "@/features/vault/vault-filters";

export const CaptureRequestSchema = CapturePayloadSchema.extend({
  collectionId: UuidSchema.nullable().optional(),
});

export type CaptureRequestInput = z.infer<typeof CaptureRequestSchema>;

const MAX_SCREENSHOT_BYTES = 10 * 1024 * 1024;
const DATA_URL_PATTERN =
  /^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/]+={0,2})$/;

type ScreenshotContentType = "image/png" | "image/jpeg" | "image/webp";

export interface DecodedScreenshotDataUrl {
  buffer: Uint8Array;
  contentType: ScreenshotContentType;
  ext: ScreenshotExtension;
}

export type DecodeScreenshotResult =
  | { ok: true; data: DecodedScreenshotDataUrl }
  | { ok: false; status: 400 | 413; error: string };

function resolveMimeMeta(
  mime: string,
): { contentType: ScreenshotContentType; ext: ScreenshotExtension } | null {
  if (mime === "png") return { contentType: "image/png", ext: "png" };
  if (mime === "jpeg" || mime === "jpg") {
    return { contentType: "image/jpeg", ext: "jpg" };
  }
  if (mime === "webp") return { contentType: "image/webp", ext: "webp" };
  return null;
}

export function decodeScreenshotDataUrl(
  dataUrl: string,
): DecodeScreenshotResult {
  const match = DATA_URL_PATTERN.exec(dataUrl);
  if (!match) {
    return {
      ok: false,
      status: 400,
      error: "Screenshot must be a base64-encoded PNG, JPEG, or WebP data URL",
    };
  }

  const meta = resolveMimeMeta(match[1]!);
  if (!meta) {
    return {
      ok: false,
      status: 400,
      error: "Unsupported screenshot image type",
    };
  }

  const buffer = new Uint8Array(Buffer.from(match[2]!, "base64"));
  if (buffer.byteLength === 0) {
    return { ok: false, status: 400, error: "Screenshot image is empty" };
  }
  if (buffer.byteLength > MAX_SCREENSHOT_BYTES) {
    return {
      ok: false,
      status: 413,
      error: "Screenshot exceeds the 10 MB limit",
    };
  }

  return {
    ok: true,
    data: { buffer, contentType: meta.contentType, ext: meta.ext },
  };
}

export async function uploadCapturedScreenshot(
  admin: ReturnType<typeof createSupabaseAdminClient>,
  userId: string,
  libraryId: string,
  screenshot: DecodedScreenshotDataUrl,
): Promise<string | null> {
  try {
    const objectPath = buildScreenshotObjectPath(
      userId,
      libraryId,
      screenshot.ext,
    );
    const { error } = await admin.storage
      .from(SCREENSHOTS_BUCKET)
      .upload(objectPath, screenshot.buffer, {
        contentType: screenshot.contentType,
        upsert: true,
        cacheControl: "3600",
      });
    if (error) return null;

    const { data } = admin.storage
      .from(SCREENSHOTS_BUCKET)
      .getPublicUrl(objectPath);
    return data.publicUrl ? `${data.publicUrl}?v=${Date.now()}` : null;
  } catch {
    return null;
  }
}

export interface CaptureLibraryParams {
  userId: string;
  input: CaptureRequestInput;
}

export type CaptureLibraryResult =
  | { ok: true; library: LibraryWithCollections; created: boolean }
  | { ok: false; status: 400 | 413 | 500; error: string };

export async function captureLibraryForUser(
  params: CaptureLibraryParams,
): Promise<CaptureLibraryResult> {
  const { userId, input } = params;

  let normalizedUrl: string;
  let domain: string;
  try {
    normalizedUrl = normalizeLibraryUrl(input.url);
    domain = extractDomainName(normalizedUrl);
  } catch {
    return {
      ok: false,
      status: 400,
      error: "Library URL must be a valid http or https URL",
    };
  }

  if (!isPublicHttpUrl(normalizedUrl)) {
    return {
      ok: false,
      status: 400,
      error: "Library URL must be a public http or https URL",
    };
  }

  let decodedScreenshot: DecodedScreenshotDataUrl | null = null;
  if (input.screenshotDataUrl !== undefined) {
    const decoded = decodeScreenshotDataUrl(input.screenshotDataUrl);
    if (!decoded.ok) {
      return { ok: false, status: decoded.status, error: decoded.error };
    }
    decodedScreenshot = decoded.data;
  }

  const admin = createSupabaseAdminClient();

  const { data: existingRow, error: existingError } = await admin
    .from("libraries")
    .select("*")
    .eq("user_id", userId)
    .eq("url", normalizedUrl)
    .maybeSingle();

  if (existingError) {
    return { ok: false, status: 500, error: "Failed to load library" };
  }

  const incomingName =
    input.title.trim().slice(0, 160) || inferLibraryTitleFromDomain(domain);
  const incomingNote = input.personalNote?.trim();

  const upsertPayload: TablesInsert<"libraries"> = existingRow
    ? {
        user_id: userId,
        url: normalizedUrl,
        domain,
        name: existingRow.name.trim() ? existingRow.name : incomingName,
        pricing: existingRow.pricing,
        stack: existingRow.stack,
        categories: existingRow.categories,
        search_keywords: existingRow.search_keywords,
        personal_note: incomingNote ? incomingNote : existingRow.personal_note,
        enrichment_status: "pending",
        enrichment_meta: parseExistingEnrichmentMeta(
          existingRow.enrichment_meta,
        ),
        screenshot_url: existingRow.screenshot_url,
      }
    : {
        user_id: userId,
        url: normalizedUrl,
        domain,
        name: incomingName,
        pricing: "free",
        stack: [],
        categories: [],
        search_keywords: Array.from(
          new Set(
            [
              incomingName.toLowerCase().slice(0, 64).trim(),
              domain.toLowerCase().slice(0, 64).trim(),
            ].filter(Boolean),
          ),
        ),
        personal_note: incomingNote ? incomingNote : null,
        enrichment_status: "pending",
      };

  const { data: upsertedRow, error: upsertError } = await admin
    .from("libraries")
    .upsert(upsertPayload, { onConflict: "user_id,url" })
    .select("*")
    .single();

  if (upsertError || !upsertedRow) {
    return { ok: false, status: 500, error: "Failed to save library" };
  }

  let finalRow = upsertedRow;

  if (decodedScreenshot) {
    const screenshotUrl = await uploadCapturedScreenshot(
      admin,
      userId,
      upsertedRow.id,
      decodedScreenshot,
    );
    if (screenshotUrl) {
      const { data: updatedRow, error: updateError } = await admin
        .from("libraries")
        .update({ screenshot_url: screenshotUrl })
        .eq("id", upsertedRow.id)
        .eq("user_id", userId)
        .select("*")
        .single();

      if (updateError || !updatedRow) {
        return {
          ok: false,
          status: 500,
          error: "Failed to save library screenshot",
        };
      }
      finalRow = updatedRow;
    }
  }

  const requestedCollectionIds = Array.from(
    new Set(
      [...input.collectionIds, input.collectionId ?? null].filter(
        (id): id is string => id !== null,
      ),
    ),
  );

  if (requestedCollectionIds.length > 0) {
    const { data: ownedCollections, error: collectionsError } = await admin
      .from("collections")
      .select("id")
      .eq("user_id", userId)
      .in("id", requestedCollectionIds);

    if (collectionsError) {
      return { ok: false, status: 500, error: "Failed to verify collections" };
    }

    const ownedCollectionIds = (ownedCollections ?? []).map(
      (collection) => collection.id,
    );

    if (ownedCollectionIds.length > 0) {
      const { error: linkError } = await admin
        .from("collection_libraries")
        .upsert(
          ownedCollectionIds.map((collectionId) => ({
            collection_id: collectionId,
            library_id: finalRow.id,
          })),
          { onConflict: "collection_id,library_id", ignoreDuplicates: true },
        );

      if (linkError) {
        return { ok: false, status: 500, error: "Failed to assign collections" };
      }
    }
  }

  const { data: links, error: linksError } = await admin
    .from("collection_libraries")
    .select("collection_id")
    .eq("library_id", finalRow.id);

  if (linksError) {
    return { ok: false, status: 500, error: "Failed to load library" };
  }

  const collectionIds = (links ?? []).map((link) => link.collection_id);

  return {
    ok: true,
    library: toLibraryWithCollections(finalRow, collectionIds),
    created: existingRow === null,
  };
}

function parseExistingEnrichmentMeta(
  value: TablesInsert<"libraries">["enrichment_meta"],
): TablesInsert<"libraries">["enrichment_meta"] {
  if (value === null || value === undefined) return null;
  const parsed = EnrichmentMetaSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}
