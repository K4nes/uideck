import {
  DEFAULT_CATEGORY_TAGS,
  PRICING_TIER_LABELS,
  VAULT_VISIBLE_CATEGORY_LIMIT,
  slugifyCollectionName,
  type Collection,
  type LibraryWithCollections,
  type PricingTier,
} from "@uideck/shared";

export interface CategoryTabItem {
  name: string;
  count: number;
}

export interface LibraryFilterOptions {
  category?: string | null;
  pricing?: readonly PricingTier[];
  collectionId?: string | null;
}

export interface CollectionShelfSummary {
  collection: Collection;
  itemCount: number;
  previewScreenshots: string[];
}

const DEFAULT_CATEGORY_ORDER = new Map<string, number>(
  DEFAULT_CATEGORY_TAGS.map((tag, index) => [tag.toLowerCase(), index]),
);

export function rankVisibleCategories(
  libraries: readonly LibraryWithCollections[],
  limit = VAULT_VISIBLE_CATEGORY_LIMIT,
  customCategories: readonly string[] = [],
  activeCategory?: string | null,
): CategoryTabItem[] {
  const counts = new Map<string, { name: string; count: number }>();

  for (const library of libraries) {
    const seen = new Set<string>();
    for (const rawCategory of library.categories) {
      const normalized = rawCategory.trim();
      if (!normalized) continue;
      const key = normalized.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);

      const existing = counts.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        counts.set(key, { name: normalized, count: 1 });
      }
    }
  }

  for (const rawCategory of customCategories) {
    const normalized = rawCategory.replace(/\s+/g, " ").trim();
    if (!normalized) continue;
    const key = normalized.toLowerCase();
    if (!counts.has(key)) {
      counts.set(key, { name: normalized, count: 0 });
    }
  }

  const ranked = Array.from(counts.values())
    .sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      const aDefault = DEFAULT_CATEGORY_ORDER.get(a.name.toLowerCase());
      const bDefault = DEFAULT_CATEGORY_ORDER.get(b.name.toLowerCase());
      if (aDefault !== undefined && bDefault !== undefined) {
        return aDefault - bDefault;
      }
      if (aDefault !== undefined) return -1;
      if (bDefault !== undefined) return 1;
      return a.name.localeCompare(b.name);
    });

  const visible = ranked.slice(0, Math.max(0, limit));
  const activeKey = activeCategory?.trim().toLowerCase();
  if (
    activeKey &&
    activeKey !== "all" &&
    !visible.some((item) => item.name.toLowerCase() === activeKey)
  ) {
    const activeItem = counts.get(activeKey);
    if (activeItem) {
      visible.push(activeItem);
    }
  }

  return [{ name: "All", count: libraries.length }, ...visible];
}

export function filterLibraries(
  libraries: readonly LibraryWithCollections[],
  options: LibraryFilterOptions,
): LibraryWithCollections[] {
  const categoryFilter =
    options.category && options.category !== "All"
      ? options.category.trim().toLowerCase()
      : null;
  const pricingSet =
    options.pricing && options.pricing.length > 0
      ? new Set(options.pricing)
      : null;
  const collectionFilter = options.collectionId ?? null;

  return libraries.filter((library) => {
    if (collectionFilter && !library.collectionIds.includes(collectionFilter)) {
      return false;
    }

    if (pricingSet && !pricingSet.has(library.pricing)) {
      return false;
    }

    if (categoryFilter) {
      const matchesCategory = library.categories.some(
        (category) => category.trim().toLowerCase() === categoryFilter,
      );
      if (!matchesCategory) return false;
    }

    return true;
  });
}

function scoreLibraryForQuery(
  library: LibraryWithCollections,
  normalizedQuery: string,
  tokens: readonly string[],
): number {
  const name = library.name.toLowerCase();
  const domain = library.domain.toLowerCase();
  const pricing = library.pricing.toLowerCase();
  const pricingLabel = PRICING_TIER_LABELS[library.pricing].toLowerCase();
  const stack = library.stack.map((item) => item.toLowerCase());
  const categories = library.categories.map((item) => item.toLowerCase());
  const keywords = library.searchKeywords.map((item) => item.toLowerCase());
  const note = (library.personalNote ?? "").toLowerCase();

  const nonPricingHaystack = [
    name,
    domain,
    ...stack,
    ...categories,
    ...keywords,
    note,
  ].join(" ");

  for (const token of tokens) {
    const matchesPricing =
      token === "free"
        ? pricing === "free"
        : pricing.includes(token) || pricingLabel.includes(token);
    if (!matchesPricing && !nonPricingHaystack.includes(token)) {
      return 0;
    }
  }

  let score = 1;

  if (name === normalizedQuery) score += 120;
  else if (name.startsWith(normalizedQuery)) score += 80;
  else if (name.includes(normalizedQuery)) score += 60;

  if (keywords.some((kw) => kw === normalizedQuery)) score += 75;
  else if (keywords.some((kw) => kw.includes(normalizedQuery))) score += 50;

  if (domain.includes(normalizedQuery)) score += 40;
  if (categories.some((cat) => cat.includes(normalizedQuery))) score += 35;
  if (stack.some((item) => item.includes(normalizedQuery))) score += 30;
  if (pricing === normalizedQuery || pricingLabel === normalizedQuery) {
    score += 25;
  }
  if (note.includes(normalizedQuery)) score += 15;

  for (const token of tokens) {
    if (name.includes(token)) score += 12;
    if (keywords.some((kw) => kw.includes(token))) score += 10;
    if (categories.some((cat) => cat.includes(token))) score += 8;
    if (stack.some((item) => item.includes(token))) score += 6;
    if (pricing === token || pricingLabel === token) score += 6;
    if (domain.includes(token)) score += 5;
    if (note.includes(token)) score += 3;
  }

  return score;
}

export function searchLibraries(
  libraries: readonly LibraryWithCollections[],
  query: string,
): LibraryWithCollections[] {
  const normalizedQuery = query.trim().toLowerCase().replace(/\s+/g, " ");
  if (!normalizedQuery) {
    return [...libraries];
  }

  const tokens = normalizedQuery.split(" ").filter(Boolean);

  return libraries
    .map((library, index) => ({
      library,
      index,
      score: scoreLibraryForQuery(library, normalizedQuery, tokens),
    }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.index - b.index;
    })
    .map((entry) => entry.library);
}

export function formatCollectionSummaryLabel(
  collectionIds: readonly string[],
  collections: readonly Collection[],
): string {
  const matched = collectionIds
    .map((id) => collections.find((collection) => collection.id === id))
    .filter((collection): collection is Collection => Boolean(collection));

  if (matched.length === 0) return "None";
  if (matched.length === 1) return matched[0]!.name;
  return `${matched[0]!.name}, +${matched.length - 1}`;
}

export function getCollectionSummaries(
  collections: readonly Collection[],
  libraries: readonly LibraryWithCollections[],
): CollectionShelfSummary[] {
  return collections.map((collection) => {
    const members = libraries.filter((library) =>
      library.collectionIds.includes(collection.id),
    );
    const previewScreenshots = members
      .map((library) => library.screenshotUrl)
      .filter((src): src is string => Boolean(src))
      .slice(0, 3);

    return {
      collection,
      itemCount: members.length,
      previewScreenshots,
    };
  });
}

export function ensureUniqueCollectionSlug(
  name: string,
  collections: readonly Collection[],
  excludeCollectionId?: string,
): string {
  const baseSlug = slugifyCollectionName(name);
  const taken = new Set(
    collections
      .filter((collection) => collection.id !== excludeCollectionId)
      .map((collection) => collection.slug),
  );

  if (!taken.has(baseSlug)) return baseSlug;

  let suffix = 2;
  while (taken.has(`${baseSlug}-${suffix}`)) {
    suffix += 1;
  }
  return `${baseSlug}-${suffix}`;
}

export function inferLibraryTitleFromDomain(domain: string): string {
  const cleaned = domain.replace(/^www\./i, "").trim();
  const root = cleaned.split(".")[0] ?? cleaned;
  const parts = root
    .split(/[-_]+/)
    .filter(Boolean)
    .map((part) => {
      if (part.toLowerCase() === "ui") return "UI";
      return part.charAt(0).toUpperCase() + part.slice(1);
    });

  return parts.length > 0 ? parts.join(" ") : cleaned;
}

export function collectCategorySuggestions(
  libraries: readonly LibraryWithCollections[],
  customCategories: readonly string[] = [],
): CategoryTabItem[] {
  const counts = new Map<string, { name: string; count: number }>();

  for (const tag of DEFAULT_CATEGORY_TAGS) {
    counts.set(tag.toLowerCase(), { name: tag, count: 0 });
  }

  for (const raw of customCategories) {
    const normalized = raw.replace(/\s+/g, " ").trim();
    if (!normalized) continue;
    const key = normalized.toLowerCase();
    if (!counts.has(key)) {
      counts.set(key, { name: normalized, count: 0 });
    }
  }

  for (const library of libraries) {
    const seen = new Set<string>();
    for (const raw of library.categories) {
      const normalized = raw.trim();
      if (!normalized) continue;
      const key = normalized.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);

      const existing = counts.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        counts.set(key, { name: normalized, count: 1 });
      }
    }
  }

  return Array.from(counts.values()).sort((a, b) => {
    if (b.count !== a.count) return b.count - a.count;
    return a.name.localeCompare(b.name);
  });
}
