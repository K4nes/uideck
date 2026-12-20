import {
  EnrichmentMetaSchema,
  USER_EDITABLE_LIBRARY_FIELDS,
  UpdateLibraryInputSchema,
  extractDomainName,
  normalizeLibraryUrl,
  type EnrichmentMeta,
  type EnrichmentSources,
} from "@uideck/shared";
import { NextResponse } from "next/server";
import type { Json, TablesUpdate } from "@/lib/supabase/database.types";
import { deleteLibraryScreenshot } from "@/lib/screenshot";
import {
  authenticateRoute,
  errorResponse,
  getLibraryWithCollections,
  parseJsonBody,
  validateInput,
  validateUuidParam,
} from "@/lib/api-helpers";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await authenticateRoute();
  if (!auth.ok) return auth.response;

  const { supabase, user } = auth;

  const { id: rawId } = await params;
  const idValidation = validateUuidParam(rawId);
  if (!idValidation.ok) return idValidation.response;
  const id = idValidation.id;

  const body = await parseJsonBody(request);
  if (!body.ok) return body.response;

  const validation = validateInput(UpdateLibraryInputSchema, body.data);
  if (!validation.ok) return validation.response;

  const input = validation.data;

  const { data: existingRow, error: fetchError } = await supabase
    .from("libraries")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (fetchError) {
    return errorResponse("Failed to load library", 500);
  }
  if (!existingRow) {
    return errorResponse("Library not found", 404);
  }

  const updatePayload: TablesUpdate<"libraries"> = {};

  if (input.name !== undefined) {
    updatePayload.name = input.name.trim();
  }

  if (input.url !== undefined) {
    try {
      const normalizedUrl = normalizeLibraryUrl(input.url);
      updatePayload.url = normalizedUrl;
      updatePayload.domain = extractDomainName(normalizedUrl);
    } catch {
      return errorResponse("Library URL must be a valid http or https URL", 400);
    }
  }

  if (input.pricing !== undefined) {
    updatePayload.pricing = input.pricing;
  }

  if (input.stack !== undefined) {
    updatePayload.stack = input.stack;
  }

  if (input.categories !== undefined) {
    updatePayload.categories = input.categories;
  }

  if (input.personalNote !== undefined) {
    const trimmedNote = input.personalNote?.trim();
    updatePayload.personal_note = trimmedNote ? trimmedNote : null;
  }

  const parsedExistingMeta =
    existingRow.enrichment_meta === null
      ? null
      : EnrichmentMetaSchema.safeParse(existingRow.enrichment_meta);
  const existingMeta =
    parsedExistingMeta?.success ? parsedExistingMeta.data : null;

  const editedFields = new Set<string>(existingMeta?.userEditedFields ?? []);
  for (const field of USER_EDITABLE_LIBRARY_FIELDS) {
    if (input[field] !== undefined) {
      editedFields.add(field);
    }
  }

  const nextSources: EnrichmentSources = { ...(existingMeta?.sources ?? {}) };
  if (input.pricing !== undefined) nextSources.pricing = "user";
  if (input.stack !== undefined) nextSources.stack = "user";
  if (input.categories !== undefined) nextSources.categories = "user";

  const nextMeta: EnrichmentMeta = EnrichmentMetaSchema.parse({
    version: existingMeta?.version ?? 1,
    model: existingMeta?.model ?? null,
    sources: nextSources,
    confidence: existingMeta?.confidence ?? 1,
    userEditedFields: USER_EDITABLE_LIBRARY_FIELDS.filter((field) =>
      editedFields.has(field),
    ),
    lastEnrichedAt: existingMeta?.lastEnrichedAt ?? null,
    errorMessage: existingMeta?.errorMessage ?? null,
  });

  updatePayload.enrichment_meta = nextMeta as unknown as Json;

  const { data: updatedRow, error: updateError } = await supabase
    .from("libraries")
    .update(updatePayload)
    .eq("id", id)
    .eq("user_id", user.id)
    .select("*")
    .single();

  if (updateError) {
    if (updateError.code === "23505") {
      return errorResponse("A library with this URL already exists", 409);
    }
    return errorResponse("Failed to update library", 500);
  }
  if (!updatedRow) {
    return errorResponse("Library not found", 404);
  }

  const library = await getLibraryWithCollections(supabase, updatedRow);
  return NextResponse.json({ library });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await authenticateRoute();
  if (!auth.ok) return auth.response;

  const { supabase, user } = auth;

  const { id: rawId } = await params;
  const idValidation = validateUuidParam(rawId);
  if (!idValidation.ok) return idValidation.response;
  const id = idValidation.id;

  const { data: deletedRow, error: deleteError } = await supabase
    .from("libraries")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (deleteError) {
    return errorResponse("Failed to delete library", 500);
  }
  if (!deletedRow) {
    return errorResponse("Library not found", 404);
  }

  // Storage cleanup is best-effort after the database row is removed.
  try {
    await deleteLibraryScreenshot(supabase, user.id, id);
  } catch {
    // Ignore storage cleanup failures.
  }

  return NextResponse.json({ deleted: true });
}
