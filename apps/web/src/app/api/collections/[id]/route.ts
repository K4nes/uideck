import {
  CollectionNameSchema,
  CollectionVisibilitySchema,
  visibilityToIsPublic,
} from "@uideck/shared";
import { NextResponse } from "next/server";
import { z } from "zod";
import type { TablesUpdate } from "@/lib/supabase/database.types";
import { mapCollectionRow } from "@/lib/supabase/mappers";
import {
  authenticateRoute,
  buildUniqueCollectionSlug,
  errorResponse,
  parseJsonBody,
  validateInput,
  validateUuidParam,
} from "@/lib/api-helpers";

const UpdateCollectionPatchSchema = z
  .object({
    name: CollectionNameSchema.optional(),
    visibility: CollectionVisibilitySchema.optional(),
  })
  .refine((value) => value.name !== undefined || value.visibility !== undefined, {
    message: "At least one collection field must be provided",
  });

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

  const validation = validateInput(UpdateCollectionPatchSchema, body.data);
  if (!validation.ok) return validation.response;

  const input = validation.data;

  const { data: existingRow, error: fetchError } = await supabase
    .from("collections")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (fetchError) {
    return errorResponse("Failed to load collection", 500);
  }
  if (!existingRow) {
    return errorResponse("Collection not found", 404);
  }

  const updatePayload: TablesUpdate<"collections"> = {};

  if (input.name !== undefined) {
    const { data: otherCollections, error: slugError } = await supabase
      .from("collections")
      .select("slug")
      .eq("user_id", user.id)
      .neq("id", id);

    if (slugError) {
      return errorResponse("Failed to load collections", 500);
    }

    const slug = buildUniqueCollectionSlug(
      input.name,
      (otherCollections ?? []).map((collection) => collection.slug),
    );

    updatePayload.name = input.name;
    updatePayload.slug = slug;
  }

  if (input.visibility !== undefined) {
    updatePayload.is_public = visibilityToIsPublic(input.visibility);
  }

  const { data: updatedRow, error: updateError } = await supabase
    .from("collections")
    .update(updatePayload)
    .eq("id", id)
    .eq("user_id", user.id)
    .select("*")
    .single();

  if (updateError || !updatedRow) {
    return errorResponse("Failed to update collection", 500);
  }

  return NextResponse.json({ collection: mapCollectionRow(updatedRow) });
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
    .from("collections")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (deleteError) {
    return errorResponse("Failed to delete collection", 500);
  }
  if (!deletedRow) {
    return errorResponse("Collection not found", 404);
  }

  return NextResponse.json({ deleted: true });
}
