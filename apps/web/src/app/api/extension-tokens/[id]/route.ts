import { NextResponse } from "next/server";
import {
  authenticateRoute,
  errorResponse,
  validateUuidParam,
} from "@/lib/api-helpers";
import {
  getExtensionTokenById,
  revokeExtensionToken,
} from "@/features/capture/extension-tokens";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await authenticateRoute();
  if (!auth.ok) return auth.response;

  const { id: rawId } = await params;
  const idValidation = validateUuidParam(rawId);
  if (!idValidation.ok) return idValidation.response;

  try {
    const token = await getExtensionTokenById(
      auth.supabase,
      auth.user.id,
      idValidation.id,
    );
    if (!token) {
      return errorResponse("Extension token not found", 404);
    }
    return NextResponse.json({ token }, { headers: NO_STORE_HEADERS });
  } catch {
    return errorResponse("Failed to load extension token", 500);
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await authenticateRoute();
  if (!auth.ok) return auth.response;

  const { id: rawId } = await params;
  const idValidation = validateUuidParam(rawId);
  if (!idValidation.ok) return idValidation.response;

  try {
    const deletedId = await revokeExtensionToken(
      auth.supabase,
      auth.user.id,
      idValidation.id,
    );
    if (!deletedId) {
      return errorResponse("Extension token not found", 404);
    }
    return NextResponse.json(
      { revoked: true, id: deletedId },
      { headers: NO_STORE_HEADERS },
    );
  } catch {
    return errorResponse("Failed to revoke extension token", 500);
  }
}
