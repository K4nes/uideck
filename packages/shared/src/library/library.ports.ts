import type { UserId } from "../identity";
import type { EnrichmentStatus, PricingTier } from "./constants";
import type {
  CategoryTag,
  EnrichmentMeta,
  Library,
  LibraryFilterQuery,
  LibraryId,
  LibrarySearchHit,
  SearchKeyword,
  TechStackTag,
  UpdateLibraryInput,
} from "./library.schema";

export type CreateLibraryParams = Omit<Library, "id" | "createdAt">;

export interface LibraryEnrichmentPatch {
  pricing?: PricingTier;
  stack?: TechStackTag[];
  categories?: CategoryTag[];
  searchKeywords?: SearchKeyword[];
  enrichmentStatus: EnrichmentStatus;
  enrichmentMeta: EnrichmentMeta | null;
}

export interface CategoryUsage {
  category: CategoryTag;
  count: number;
}

export interface LibraryRepository {
  findById(id: LibraryId): Promise<Library | null>;
  findByUserId(userId: UserId): Promise<Library[]>;
  findByUrlForUser(userId: UserId, url: string): Promise<Library | null>;
  search(
    userId: UserId,
    query: LibraryFilterQuery,
  ): Promise<LibrarySearchHit[]>;
  create(params: CreateLibraryParams): Promise<Library>;
  update(
    id: LibraryId,
    userId: UserId,
    input: UpdateLibraryInput,
  ): Promise<Library>;
  delete(id: LibraryId, userId: UserId): Promise<void>;
  updateEnrichment(
    id: LibraryId,
    userId: UserId,
    patch: LibraryEnrichmentPatch,
  ): Promise<Library>;
  listTopCategories(userId: UserId, limit?: number): Promise<CategoryUsage[]>;
}
