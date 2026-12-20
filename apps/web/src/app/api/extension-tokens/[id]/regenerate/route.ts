import { ExtensionTokenLabelSchema } from "@uideck/shared";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  authenticateRoute,
  errorResponse,
  validateInput,
  validateUuidParam,
} from "@/lib/api-helpers";
import { regenerateExtensionToken } from "@/features/capture/extension-tokens";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

const RegenerateExtensionTokenInputSchema = z.object({
  label: ExtensionTokenLabelSchema.optional(),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await authenticateRoute();
  if (!auth.ok) return auth.response;

  const { id: rawId } = await params;
  const idValidation = validateUuidParam(rawId);
  if (!idValidation.ok) return idValidation.response;

  const rawText = await request.text();
  let labelOverride: string | undefined;

  if (rawText.trim().length > 0) {
    let parsedBody: unknown;
    try {
      parsedBody = JSON.parse(rawText);
    } catch {
      return errorResponse("Invalid JSON request body", 400);
    }

    const validation = validateInput(
      RegenerateExtensionTokenInputSchema,
      parsedBody,
    );
    if (!validation.ok) return validation.response;

    labelOverride = validation.data.label;
  }

  try {
    const result = await regenerateExtensionToken(
      auth.supabase,
      auth.user.id,
      idValidation.id,
      labelOverride,
    );
    if (!result) {
      return errorResponse("Extension token not found", 404);
    }
    return NextResponse.json(result, {
      status: 201,
      headers: NO_STORE_HEADERS,
    });
  } catch {
    return errorResponse("Failed to regenerate extension token", 500);
  }
}
