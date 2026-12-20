import { MintExtensionTokenInputSchema } from "@uideck/shared";
import { NextResponse } from "next/server";
import {
  authenticateRoute,
  errorResponse,
  validateInput,
} from "@/lib/api-helpers";
import {
  listExtensionTokens,
  mintExtensionToken,
} from "@/features/capture/extension-tokens";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

const DEFAULT_TOKEN_LABEL = "Chrome Extension";

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function GET() {
  const auth = await authenticateRoute();
  if (!auth.ok) return auth.response;

  try {
    const tokens = await listExtensionTokens(auth.supabase, auth.user.id);
    return NextResponse.json({ tokens }, { headers: NO_STORE_HEADERS });
  } catch {
    return errorResponse("Failed to load extension tokens", 500);
  }
}

export async function POST(request: Request) {
  const auth = await authenticateRoute();
  if (!auth.ok) return auth.response;

  const rawText = await request.text();
  let parsedBody: unknown = {};

  if (rawText.trim() !== "") {
    try {
      parsedBody = JSON.parse(rawText);
    } catch {
      return errorResponse("Invalid JSON request body", 400);
    }
  }

  if (!isPlainObject(parsedBody)) {
    return errorResponse("Request body must be a JSON object", 400);
  }

  const candidate = {
    ...parsedBody,
    label:
      parsedBody.label === undefined ? DEFAULT_TOKEN_LABEL : parsedBody.label,
  };

  const validation = validateInput(MintExtensionTokenInputSchema, candidate);
  if (!validation.ok) return validation.response;

  const input = validation.data;

  try {
    const minted = await mintExtensionToken({
      supabase: auth.supabase,
      userId: auth.user.id,
      label: input.label,
      scopes: input.scopes,
    });
    return NextResponse.json(minted, {
      status: 201,
      headers: NO_STORE_HEADERS,
    });
  } catch {
    return errorResponse("Failed to create extension token", 500);
  }
}
