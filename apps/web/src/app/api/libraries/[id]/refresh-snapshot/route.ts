import { NextResponse } from "next/server";
import type { Tables } from "@/lib/supabase/database.types";
import { uploadLibraryScreenshot } from "@/lib/screenshot";
import {
  authenticateRoute,
  errorResponse,
  getLibraryWithCollections,
  validateUuidParam,
} from "@/lib/api-helpers";

export const maxDuration = 60;

export async function POST(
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

  const capturedUrl = await uploadLibraryScreenshot(
    supabase,
    user.id,
    existingRow.id,
    existingRow.url,
  );

  let finalRow: Tables<"libraries"> = existingRow;
  if (capturedUrl) {
    const { data: updatedRow, error: updateError } = await supabase
      .from("libraries")
      .update({ screenshot_url: capturedUrl })
      .eq("id", id)
      .eq("user_id", user.id)
      .select("*")
      .single();

    if (updateError || !updatedRow) {
      return errorResponse("Failed to update screenshot", 500);
    }
    finalRow = updatedRow;
  }

  const library = await getLibraryWithCollections(supabase, finalRow);
  return NextResponse.json({ library, captured: Boolean(capturedUrl) });
}
