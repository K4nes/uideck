import {
  CreateCollectionInputSchema,
  visibilityToIsPublic,
} from "@uideck/shared";
import { NextResponse } from "next/server";
import { mapCollectionRow } from "@/lib/supabase/mappers";
import {
  authenticateRoute,
  buildUniqueCollectionSlug,
  errorResponse,
  parseJsonBody,
  validateInput,
} from "@/lib/api-helpers";

export async function GET() {
  const auth = await authenticateRoute();
  if (!auth.ok) return auth.response;

  const { supabase, user } = auth;

  const { data: rows, error } = await supabase
    .from("collections")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    return errorResponse("Failed to load collections", 500);
  }

  const collections = (rows ?? []).map(mapCollectionRow);
  return NextResponse.json({ collections });
}

export async function POST(request: Request) {
  const auth = await authenticateRoute();
  if (!auth.ok) return auth.response;

  const { supabase, user } = auth;

  const body = await parseJsonBody(request);
  if (!body.ok) return body.response;

  const validation = validateInput(CreateCollectionInputSchema, body.data);
  if (!validation.ok) return validation.response;

  const input = validation.data;

  const { data: existingCollections, error: slugError } = await supabase
    .from("collections")
    .select("slug")
    .eq("user_id", user.id);

  if (slugError) {
    return errorResponse("Failed to load collections", 500);
  }

  const slug = buildUniqueCollectionSlug(
    input.name,
    (existingCollections ?? []).map((collection) => collection.slug),
  );

  const { data: row, error: insertError } = await supabase
    .from("collections")
    .insert({
      user_id: user.id,
      name: input.name,
      slug,
      is_public: visibilityToIsPublic(input.visibility),
    })
    .select("*")
    .single();

  if (insertError || !row) {
    return errorResponse("Failed to create collection", 500);
  }

  return NextResponse.json(
    { collection: mapCollectionRow(row) },
    { status: 201 },
  );
}
