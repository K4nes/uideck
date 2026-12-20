import {
  CreateLibraryInputSchema,
  EnrichmentMetaSchema,
  USER_EDITABLE_LIBRARY_FIELDS,
  extractDomainName,
  normalizeLibraryUrl,
  type EnrichmentMeta,
  type EnrichmentSources,
} from "@uideck/shared";
import { NextResponse, after } from "next/server";
import type { Json, TablesInsert } from "@/lib/supabase/database.types";
import { isPublicHttpUrl, uploadLibraryScreenshot } from "@/lib/screenshot";
import { runLibraryMetadataCrawl } from "@/features/enrichment";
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

export const maxDuration = 60;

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

  if (!isPublicHttpUrl(normalizedUrl)) {
    return errorResponse("Library URL must be a public http or https URL", 400);
  }

  const { data: existingRow, error: existingError } = await supabase
    .from("libraries")
    .select("*")
    .eq("user_id", user.id)
    .eq("url", normalizedUrl)
    .maybeSingle();

  if (existingError) {
    return errorResponse("Failed to load library", 500);
  }

  const parsedExistingMeta =
    existingRow?.enrichment_meta === null ||
    existingRow?.enrichment_meta === undefined
      ? null
      : EnrichmentMetaSchema.safeParse(existingRow.enrichment_meta);
  const existingMeta =
    parsedExistingMeta?.success ? parsedExistingMeta.data : null;

  const editedFields = new Set<string>(existingMeta?.userEditedFields ?? []);
  const nextSources: EnrichmentSources = { ...(existingMeta?.sources ?? {}) };

  if (editedFields.has("pricing")) nextSources.pricing = "user";
  if (input.pricing === "paid") {
    editedFields.add("pricing");
    nextSources.pricing = "user";
  }
  if (input.categories.length > 0) {
    editedFields.add("categories");
    nextSources.categories = "user";
  }
  if (input.stack.length > 0) {
    editedFields.add("stack");
    nextSources.stack = "user";
  }

  const nextMeta: EnrichmentMeta | null =
    editedFields.size > 0 || existingMeta !== null
      ? EnrichmentMetaSchema.parse({
          version: existingMeta?.version ?? 1,
          model: existingMeta?.model ?? null,
          sources: nextSources,
          confidence: existingMeta?.confidence ?? 1,
          userEditedFields: USER_EDITABLE_LIBRARY_FIELDS.filter((field) =>
            editedFields.has(field),
          ),
          lastEnrichedAt: existingMeta?.lastEnrichedAt ?? null,
          errorMessage: null,
        })
      : null;

  const name =
    input.name?.trim() ||
    (existingRow?.name.trim() ? existingRow.name : inferLibraryTitleFromDomain(domain));
  const trimmedNote = input.personalNote?.trim();
  const personalNote = trimmedNote
    ? trimmedNote
    : (existingRow?.personal_note ?? null);
  const seedKeywords = Array.from(
    new Set(
      [
        name.toLowerCase().slice(0, 64).trim(),
        domain.toLowerCase().slice(0, 64).trim(),
      ].filter(Boolean),
    ),
  );
  const searchKeywords = existingRow
    ? Array.from(new Set([...existingRow.search_keywords, ...seedKeywords]))
    : seedKeywords;

  const upsertPayload: TablesInsert<"libraries"> = {
    user_id: user.id,
    url: normalizedUrl,
    domain,
    name,
    pricing:
      input.pricing ?? (existingRow ? existingRow.pricing : "free"),
    stack:
      input.stack.length > 0 ? input.stack : (existingRow?.stack ?? []),
    categories:
      input.categories.length > 0
        ? input.categories
        : (existingRow?.categories ?? []),
    search_keywords: searchKeywords,
    personal_note: personalNote,
    enrichment_status: "pending",
    ...(nextMeta ? { enrichment_meta: nextMeta as unknown as Json } : {}),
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

  let finalRow = upsertedRow;
  if (capturedUrl) {
    const { data: screenshotRow, error: screenshotError } = await supabase
      .from("libraries")
      .update({ screenshot_url: capturedUrl })
      .eq("id", upsertedRow.id)
      .eq("user_id", user.id)
      .select("*")
      .single();

    if (screenshotError || !screenshotRow) {
      return errorResponse("Failed to save library screenshot", 500);
    }
    finalRow = screenshotRow;
  }

  after(async () => {
    await runLibraryMetadataCrawl({
      libraryId: finalRow.id,
      userId: user.id,
    });
  });

  const library = await getLibraryWithCollections(supabase, finalRow);
  return NextResponse.json({ library }, { status: 201 });
}
