import { CategoryTagSchema } from "@uideck/shared";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  authenticateRoute,
  errorResponse,
  parseJsonBody,
  validateInput,
} from "@/lib/api-helpers";

const CreateCategoryBodySchema = z.object({
  name: CategoryTagSchema,
});

const UNIQUE_VIOLATION_CODE = "23505";

export async function GET() {
  const auth = await authenticateRoute();
  if (!auth.ok) return auth.response;

  const { supabase, user } = auth;

  const { data: rows, error } = await supabase
    .from("categories")
    .select("id, name, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true });

  if (error) {
    return errorResponse("Failed to load categories", 500);
  }

  return NextResponse.json({
    categories: (rows ?? []).map((row) => ({
      id: row.id,
      name: row.name,
      createdAt: row.created_at,
    })),
  });
}

export async function POST(request: Request) {
  const auth = await authenticateRoute();
  if (!auth.ok) return auth.response;

  const { supabase, user } = auth;

  const body = await parseJsonBody(request);
  if (!body.ok) return body.response;

  const validation = validateInput(CreateCategoryBodySchema, body.data);
  if (!validation.ok) return validation.response;

  const { name } = validation.data;

  const { data: row, error: insertError } = await supabase
    .from("categories")
    .insert({
      user_id: user.id,
      name,
    })
    .select("id, name, created_at")
    .single();

  if (insertError) {
    if (insertError.code === UNIQUE_VIOLATION_CODE) {
      return errorResponse("Category already exists", 409);
    }
    return errorResponse("Failed to create category", 500);
  }

  if (!row) {
    return errorResponse("Failed to create category", 500);
  }

  return NextResponse.json(
    {
      category: {
        id: row.id,
        name: row.name,
        createdAt: row.created_at,
      },
    },
    { status: 201 },
  );
}
