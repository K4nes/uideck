import { USER_EDITABLE_LIBRARY_FIELDS } from "../library";
import type {
  CategoryTag,
  EnrichmentMeta,
  EnrichmentSources,
  Library,
  PricingTier,
  SearchKeyword,
  TechStackTag,
  UserEditableLibraryField,
} from "../library";
import type { EnrichmentProposal } from "./enrichment.schema";

export type EnrichmentMergeCurrent = Pick<
  Library,
  "pricing" | "stack" | "categories" | "searchKeywords" | "enrichmentMeta"
>;

export interface EnrichmentMergeResult {
  pricing: PricingTier;
  stack: TechStackTag[];
  categories: CategoryTag[];
  searchKeywords: SearchKeyword[];
  enrichmentMeta: EnrichmentMeta;
}

function normalizeTag(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function dedupeTags(values: readonly string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const value of values) {
    const normalized = normalizeTag(value);
    const key = normalized.toLowerCase();
    if (!normalized || seen.has(key)) continue;
    seen.add(key);
    result.push(normalized);
  }

  return result;
}

function dedupeKeywords(values: readonly string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const value of values) {
    const normalized = normalizeTag(value).toLowerCase();
    if (!normalized || seen.has(normalized)) continue;
    seen.add(normalized);
    result.push(normalized);
  }

  return result;
}

export function mergeEnrichmentRespectingUserEdits(
  current: EnrichmentMergeCurrent,
  proposal: EnrichmentProposal,
): EnrichmentMergeResult {
  const userEdited = new Set<UserEditableLibraryField>(
    current.enrichmentMeta?.userEditedFields ?? [],
  );

  const pricing = userEdited.has("pricing")
    ? current.pricing
    : proposal.pricing;

  const stack = userEdited.has("stack")
    ? [...current.stack]
    : dedupeTags([...current.stack, ...proposal.stack]);

  const categories = userEdited.has("categories")
    ? [...current.categories]
    : dedupeTags([...current.categories, ...proposal.categories]);

  const searchKeywords = dedupeKeywords([
    ...current.searchKeywords,
    ...proposal.searchKeywords,
  ]);

  const sources: EnrichmentSources = {
    ...(current.enrichmentMeta?.sources ?? {}),
    ...proposal.meta.sources,
  };

  if (userEdited.has("pricing")) sources.pricing = "user";
  if (userEdited.has("stack")) sources.stack = "user";
  if (userEdited.has("categories")) sources.categories = "user";

  const enrichmentMeta: EnrichmentMeta = {
    ...proposal.meta,
    sources,
    userEditedFields: USER_EDITABLE_LIBRARY_FIELDS.filter((field) =>
      userEdited.has(field),
    ),
  };

  return {
    pricing,
    stack,
    categories,
    searchKeywords,
    enrichmentMeta,
  };
}
