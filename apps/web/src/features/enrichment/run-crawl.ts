import {
  EnrichmentMetaSchema,
  mergeEnrichmentRespectingUserEdits,
  type DomSignals,
  type EnrichmentMeta,
  type EnrichmentProposal,
  type EnrichmentSources,
} from "@uideck/shared";
import { isPublicHttpUrl } from "@/lib/screenshot";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/database.types";
import { crawlPublicLibraryPage } from "./crawler";
import { extractLibraryHeuristics } from "./heuristics";

export interface RunLibraryMetadataCrawlParams {
  libraryId: string;
  userId: string;
  domSignals?: DomSignals;
}

const MAX_MERGED_KEYWORDS = 80;
const MAX_ERROR_MESSAGE_LENGTH = 500;

const SELECTED_COLUMNS =
  "id, user_id, url, domain, name, pricing, stack, categories, search_keywords, enrichment_status, enrichment_meta";

function parseExistingMeta(value: unknown): EnrichmentMeta | null {
  if (value === null || value === undefined) return null;
  const parsed = EnrichmentMetaSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

function buildFailureMeta(
  existingMeta: EnrichmentMeta | null,
  errorMessage: string,
): EnrichmentMeta {
  return EnrichmentMetaSchema.parse({
    version: 1,
    model: null,
    sources: existingMeta?.sources ?? {},
    confidence: existingMeta?.confidence ?? 0,
    userEditedFields: existingMeta?.userEditedFields ?? [],
    lastEnrichedAt: new Date().toISOString(),
    errorMessage: errorMessage.slice(0, MAX_ERROR_MESSAGE_LENGTH),
  });
}

function sanitizeErrorMessage(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  const cleaned = raw.replace(/\s+/g, " ").trim();
  return (cleaned || "Enrichment failed").slice(0, MAX_ERROR_MESSAGE_LENGTH);
}

export async function runLibraryMetadataCrawl(
  params: RunLibraryMetadataCrawlParams,
): Promise<void> {
  let supabase: ReturnType<typeof createSupabaseAdminClient> | null = null;
  let existingMeta: EnrichmentMeta | null = null;

  try {
    supabase = createSupabaseAdminClient();

    const { data: row, error: selectError } = await supabase
      .from("libraries")
      .select(SELECTED_COLUMNS)
      .eq("id", params.libraryId)
      .eq("user_id", params.userId)
      .maybeSingle();

    if (selectError || !row) return;

    existingMeta = parseExistingMeta(row.enrichment_meta);

    const adminClient = supabase;
    const markFailed = async (errorMessage: string): Promise<void> => {
      const meta = buildFailureMeta(existingMeta, errorMessage);
      await adminClient
        .from("libraries")
        .update({
          enrichment_status: "failed",
          enrichment_meta: meta as unknown as Json,
        })
        .eq("id", params.libraryId)
        .eq("user_id", params.userId);
    };

    if (!isPublicHttpUrl(row.url)) {
      await markFailed("Library URL is not a public HTTP(S) URL");
      return;
    }

    const crawlResult = await crawlPublicLibraryPage(
      row.url,
      params.domSignals,
    );

    if (!crawlResult.crawlSucceeded && !crawlResult.usedExtensionSignals) {
      await markFailed("Unable to fetch public library page");
      return;
    }

    const heuristics = extractLibraryHeuristics({
      url: row.url,
      domain: row.domain,
      title: crawlResult.domSignals.title || row.name,
      domSignals: crawlResult.domSignals,
      headings: crawlResult.headings,
    });

    const sources: EnrichmentSources = {};
    if (heuristics.pricingHint !== null) sources.pricing = "dom_heuristic";
    if (heuristics.searchKeywords.length > 0) {
      sources.searchKeywords = "dom_heuristic";
    }

    const proposal: EnrichmentProposal = {
      pricing: heuristics.pricingHint ?? row.pricing,
      stack: [],
      categories: [],
      searchKeywords: heuristics.searchKeywords,
      meta: EnrichmentMetaSchema.parse({
        version: 1,
        model: null,
        sources,
        confidence: heuristics.confidence,
        userEditedFields: existingMeta?.userEditedFields ?? [],
        lastEnrichedAt: new Date().toISOString(),
        errorMessage: null,
      }),
    };

    const merged = mergeEnrichmentRespectingUserEdits(
      {
        pricing: row.pricing,
        stack: row.stack,
        categories: row.categories,
        searchKeywords: row.search_keywords,
        enrichmentMeta: existingMeta,
      },
      proposal,
    );

    const mergedSearchKeywords = merged.searchKeywords.slice(
      0,
      MAX_MERGED_KEYWORDS,
    );
    const validatedMeta = EnrichmentMetaSchema.parse(merged.enrichmentMeta);

    const { error: updateError } = await supabase
      .from("libraries")
      .update({
        pricing: merged.pricing,
        stack: merged.stack,
        categories: merged.categories,
        search_keywords: mergedSearchKeywords,
        enrichment_status: "ready",
        enrichment_meta: validatedMeta as unknown as Json,
      })
      .eq("id", params.libraryId)
      .eq("user_id", params.userId);

    if (updateError) return;
  } catch (err) {
    if (!supabase) return;
    try {
      const failureMeta = buildFailureMeta(
        existingMeta,
        sanitizeErrorMessage(err),
      );
      await supabase
        .from("libraries")
        .update({
          enrichment_status: "failed",
          enrichment_meta: failureMeta as unknown as Json,
        })
        .eq("id", params.libraryId)
        .eq("user_id", params.userId);
    } catch {
      // Best-effort failure persistence; never throw out of after().
    }
  }
}
