import { CategoryTagSchema } from "@uideck/shared";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  authenticateRoute,
  errorResponse,
  parseJsonBody,
  validateInput,
  validateUuidParam,
} from "@/lib/api-helpers";

const RenameCategoryBodySchema = z.object({
  name: CategoryTagSchema,
});

const UNIQUE_VIOLATION_CODE = "23505";

function normalizeCategoryKey(name: string): string {
  return name.trim().toLowerCase();
}

function dedupeCategoryList(categories: readonly string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const category of categories) {
    const key = normalizeCategoryKey(category);
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(category);
  }
  return result;
}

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

  const validation = validateInput(RenameCategoryBodySchema, body.data);
  if (!validation.ok) return validation.response;

  const newName = validation.data.name;

  const { data: existingRow, error: fetchError } = await supabase
    .from("categories")
    .select("id, name, created_at")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (fetchError) {
    return errorResponse("Failed to load category", 500);
  }
  if (!existingRow) {
    return errorResponse("Category not found", 404);
  }

  const oldName = existingRow.name;

  if (oldName === newName) {
    return NextResponse.json({
      category: {
        id: existingRow.id,
        name: existingRow.name,
        createdAt: existingRow.created_at,
      },
    });
  }

  const { data: updatedRow, error: updateError } = await supabase
    .from("categories")
    .update({ name: newName })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id, name, created_at")
    .single();

  if (updateError) {
    if (updateError.code === UNIQUE_VIOLATION_CODE) {
      return errorResponse("Category already exists", 409);
    }
    return errorResponse("Failed to rename category", 500);
  }

  const oldKey = normalizeCategoryKey(oldName);
  const newKey = normalizeCategoryKey(newName);

  const { data: libraries, error: librariesError } = await supabase
    .from("libraries")
    .select("id, categories")
    .eq("user_id", user.id);

  if (librariesError) {
    return errorResponse("Failed to update library categories", 500);
  }

  const affectedLibraries = (libraries ?? []).filter((library) =>
    (library.categories ?? []).some(
      (category) => normalizeCategoryKey(category) === oldKey,
    ),
  );

  for (const library of affectedLibraries) {
    const mapped = (library.categories ?? []).map((category) => {
      const key = normalizeCategoryKey(category);
      if (key === oldKey || key === newKey) return newName;
      return category;
    });

    const nextCategories = dedupeCategoryList(mapped);

    const { error: libraryUpdateError } = await supabase
      .from("libraries")
      .update({ categories: nextCategories })
      .eq("id", library.id)
      .eq("user_id", user.id);

    if (libraryUpdateError) {
      return errorResponse("Failed to update library categories", 500);
    }
  }

  return NextResponse.json({
    category: {
      id: updatedRow.id,
      name: updatedRow.name,
      createdAt: updatedRow.created_at,
    },
  });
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
    .from("categories")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id, name")
    .maybeSingle();

  if (deleteError) {
    return errorResponse("Failed to delete category", 500);
  }
  if (!deletedRow) {
    return errorResponse("Category not found", 404);
  }

  const deletedKey = normalizeCategoryKey(deletedRow.name);

  const { data: libraries, error: librariesError } = await supabase
    .from("libraries")
    .select("id, categories")
    .eq("user_id", user.id);

  if (librariesError) {
    return errorResponse("Failed to update library categories", 500);
  }

  const affectedLibraries = (libraries ?? []).filter((library) =>
    (library.categories ?? []).some(
      (category) => normalizeCategoryKey(category) === deletedKey,
    ),
  );

  for (const library of affectedLibraries) {
    const nextCategories = (library.categories ?? []).filter(
      (category) => normalizeCategoryKey(category) !== deletedKey,
    );

    const { error: libraryUpdateError } = await supabase
      .from("libraries")
      .update({ categories: nextCategories })
      .eq("id", library.id)
      .eq("user_id", user.id);

    if (libraryUpdateError) {
      return errorResponse("Failed to update library categories", 500);
    }
  }

  return NextResponse.json({
    deleted: true,
    id: deletedRow.id,
    name: deletedRow.name,
  });
}
