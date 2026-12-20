import { after, NextResponse } from "next/server";
import {
  CaptureRequestSchema,
  captureLibraryForUser,
} from "@/features/capture/capture-service";
import { verifyExtensionBearerToken } from "@/features/capture/extension-tokens";
import { runLibraryMetadataCrawl } from "@/features/enrichment";
import { parseJsonBody, validateInput } from "@/lib/api-helpers";

export const maxDuration = 60;

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

export async function POST(request: Request) {
  const auth = await verifyExtensionBearerToken(request, ["capture:write"]);
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.error },
      { status: auth.status, headers: NO_STORE_HEADERS },
    );
  }

  const body = await parseJsonBody(request);
  if (!body.ok) return body.response;

  const validation = validateInput(CaptureRequestSchema, body.data);
  if (!validation.ok) return validation.response;

  const result = await captureLibraryForUser({
    userId: auth.userId,
    input: validation.data,
  });

  if (!result.ok) {
    return NextResponse.json(
      { error: result.error },
      { status: result.status, headers: NO_STORE_HEADERS },
    );
  }

  after(async () => {
    await runLibraryMetadataCrawl({
      libraryId: result.library.id,
      userId: auth.userId,
      domSignals: validation.data.domSignals,
    });
  });

  return NextResponse.json(
    { library: result.library, created: result.created },
    { status: 201, headers: NO_STORE_HEADERS },
  );
}
