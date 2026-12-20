import {
  LibraryUrlSchema,
  extractDomainName,
  normalizeLibraryUrl,
} from "@uideck/shared";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  authenticateRoute,
  errorResponse,
  parseJsonBody,
  validateInput,
} from "@/lib/api-helpers";
import {
  captureWebsiteScreenshotPreviewUrl,
  isPublicHttpUrl,
} from "@/lib/screenshot";

export const maxDuration = 60;

const PreviewRequestSchema = z.object({
  url: LibraryUrlSchema,
});

export async function POST(request: Request) {
  const auth = await authenticateRoute();
  if (!auth.ok) return auth.response;

  const body = await parseJsonBody(request);
  if (!body.ok) return body.response;

  const validation = validateInput(PreviewRequestSchema, body.data);
  if (!validation.ok) return validation.response;

  let normalizedUrl: string;
  let domain: string;
  try {
    normalizedUrl = normalizeLibraryUrl(validation.data.url);
    domain = extractDomainName(normalizedUrl);
  } catch {
    return errorResponse("Library URL must be a valid http or https URL", 400);
  }

  if (!isPublicHttpUrl(normalizedUrl)) {
    return errorResponse("URL must be a public http or https website", 400);
  }

  const previewUrl = await captureWebsiteScreenshotPreviewUrl(normalizedUrl);

  return NextResponse.json(
    {
      url: normalizedUrl,
      domain,
      previewUrl,
    },
    {
      headers: {
        "Cache-Control": "private, max-age=120",
      },
    },
  );
}
