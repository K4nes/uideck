import { NextResponse } from "next/server";
import { z } from "zod";
import {
  authenticateRoute,
  errorResponse,
  parseJsonBody,
  validateInput,
  validateUuidParam,
} from "@/lib/api-helpers";

const SetLibraryCollectionsBodySchema = z.object({
  collectionIds: z.array(z.uuid()).max(50),
});

export async function PUT(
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

  const validation = validateInput(SetLibraryCollectionsBodySchema, body.data);
  if (!validation.ok) return validation.response;

  const input = validation.data;

  const { data: libraryRow, error: libraryError } = await supabase
    .from("libraries")
    .select("id")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (libraryError) {
    return errorResponse("Failed to load library", 500);
  }
  if (!libraryRow) {
    return errorResponse("Library not found", 404);
  }

  const uniqueRequestedIds = Array.from(new Set(input.collectionIds));
  let validDesiredIds: string[] = [];

  if (uniqueRequestedIds.length > 0) {
    const { data: ownedCollections, error: ownedError } = await supabase
      .from("collections")
      .select("id")
      .eq("user_id", user.id)
      .in("id", uniqueRequestedIds);

    if (ownedError) {
      return errorResponse("Failed to verify collections", 500);
    }

    const ownedIdSet = new Set(
      (ownedCollections ?? []).map((collection) => collection.id),
    );
    validDesiredIds = uniqueRequestedIds.filter((collectionId) =>
      ownedIdSet.has(collectionId),
    );
  }

  const { data: existingLinks, error: existingError } = await supabase
    .from("collection_libraries")
    .select("collection_id")
    .eq("library_id", id);

  if (existingError) {
    return errorResponse("Failed to load library collections", 500);
  }

  const existingIds = new Set(
    (existingLinks ?? []).map((link) => link.collection_id),
  );
  const desiredSet = new Set(validDesiredIds);
  const toRemove = Array.from(existingIds).filter(
    (collectionId) => !desiredSet.has(collectionId),
  );
  const toAdd = validDesiredIds.filter(
    (collectionId) => !existingIds.has(collectionId),
  );

  if (toRemove.length > 0) {
    const { error: deleteError } = await supabase
      .from("collection_libraries")
      .delete()
      .eq("library_id", id)
      .in("collection_id", toRemove);

    if (deleteError) {
      return errorResponse("Failed to update library collections", 500);
    }
  }

  if (toAdd.length > 0) {
    const { error: insertError } = await supabase
      .from("collection_libraries")
      .insert(
        toAdd.map((collectionId) => ({
          collection_id: collectionId,
          library_id: id,
        })),
      );

    if (insertError) {
      return errorResponse("Failed to update library collections", 500);
    }
  }

  return NextResponse.json({ libraryId: id, collectionIds: validDesiredIds });
}
