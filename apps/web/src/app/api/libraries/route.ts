import {
  CreateLibraryInputSchema,
  extractDomainName,
  normalizeLibraryUrl,
} from "@uideck/shared";
import { NextResponse } from "next/server";
import type { TablesInsert } from "@/lib/supabase/database.types";
import { uploadLibraryScreenshot } from "@/lib/screenshot";
import { inferLibraryTitleFromDomain } from "@/features/vault/vault-filters";
import {
  authenticateRoute,
  errorResponse,
  getLibraryWithCollections,
  groupCollectionIdsByLibrary,
  parseJsonBody,
  toLibraryWithCollections,
  validateInput,
} from "@/lib/api-helpers";

export async function GET() {
  const auth = await authenticateRoute();
  if (!auth.ok) return auth.response;

  const { supabase, user } = auth;

  const [librariesResult, linksResult] = await Promise.all([
    supabase
      .from("libraries")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase.from("collection_libraries").select("collection_id, library_id"),
  ]);

  if (librariesResult.error || linksResult.error) {
    return errorResponse("Failed to load libraries", 500);
  }

  const grouped = groupCollectionIdsByLibrary(linksResult.data ?? []);
  const libraries = (librariesResult.data ?? []).map((row) =>
    toLibraryWithCollections(row, grouped.get(row.id) ?? []),
  );

  return NextResponse.json({ libraries });
}

export async function POST(request: Request) {
  const auth = await authenticateRoute();
  if (!auth.ok) return auth.response;

  const { supabase, user } = auth;

  const body = await parseJsonBody(request);
  if (!body.ok) return body.response;

  const validation = validateInput(CreateLibraryInputSchema, body.data);
  if (!validation.ok) return validation.response;

  const input = validation.data;

  let normalizedUrl: string;
  let domain: string;
  try {
    normalizedUrl = normalizeLibraryUrl(input.url);
    domain = extractDomainName(normalizedUrl);
  } catch {
    return errorResponse("Library URL must be a valid http or https URL", 400);
  }

  const name = input.name?.trim() || inferLibraryTitleFromDomain(domain);
  const trimmedNote = input.personalNote?.trim();
  const personalNote = trimmedNote ? trimmedNote : null;
  const searchKeywords = Array.from(
    new Set([name.toLowerCase(), domain]),
  );

  const upsertPayload: TablesInsert<"libraries"> = {
    user_id: user.id,
    url: normalizedUrl,
    domain,
    name,
    pricing: input.pricing ?? "free",
    stack: input.stack,
    categories: input.categories,
    search_keywords: searchKeywords,
    personal_note: personalNote,
    enrichment_status: "pending",
    ...(input.screenshotUrl !== undefined
      ? { screenshot_url: input.screenshotUrl }
      : {}),
  };

  const { data: upsertedRow, error: upsertError } = await supabase
    .from("libraries")
    .upsert(upsertPayload, { onConflict: "user_id,url" })
    .select("*")
    .single();

  if (upsertError || !upsertedRow) {
    return errorResponse("Failed to save library", 500);
  }

  const uniqueCollectionIds = Array.from(new Set(input.collectionIds));
  if (uniqueCollectionIds.length > 0) {
    const { data: ownedCollections, error: collectionsError } = await supabase
      .from("collections")
      .select("id")
      .eq("user_id", user.id)
      .in("id", uniqueCollectionIds);

    if (collectionsError) {
      return errorResponse("Failed to verify collections", 500);
    }

    const ownedCollectionIds = (ownedCollections ?? []).map(
      (collection) => collection.id,
    );

    if (ownedCollectionIds.length > 0) {
      const { error: linkError } = await supabase
        .from("collection_libraries")
        .upsert(
          ownedCollectionIds.map((collectionId) => ({
            collection_id: collectionId,
            library_id: upsertedRow.id,
          })),
          { onConflict: "collection_id,library_id", ignoreDuplicates: true },
        );

      if (linkError) {
        return errorResponse("Failed to assign collections", 500);
      }
    }
  }

  const capturedUrl = await uploadLibraryScreenshot(
    supabase,
    user.id,
    upsertedRow.id,
    normalizedUrl,
  );

  const { data: finalRow, error: finalError } = await supabase
    .from("libraries")
    .update({
      enrichment_status: "ready",
      screenshot_url: capturedUrl ?? upsertedRow.screenshot_url,
    })
    .eq("id", upsertedRow.id)
    .eq("user_id", user.id)
    .select("*")
    .single();

  if (finalError || !finalRow) {
    return errorResponse("Failed to finalize library", 500);
  }

  const library = await getLibraryWithCollections(supabase, finalRow);
  return NextResponse.json({ library }, { status: 201 });
}
