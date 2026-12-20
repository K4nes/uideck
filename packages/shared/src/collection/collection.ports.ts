import type { UserId, UsernameHandle } from "../identity";
import type { LibraryId } from "../library";
import type {
  Collection,
  CollectionId,
  CollectionLibrary,
  CollectionName,
  CollectionSlug,
  CollectionSummary,
  CollectionVisibility,
  CreateCollectionInput,
  PublicCollectionView,
} from "./collection.schema";

export interface CollectionRepository {
  findById(id: CollectionId): Promise<Collection | null>;
  findByUserId(userId: UserId): Promise<CollectionSummary[]>;
  findPublicByUsernameAndSlug(
    username: UsernameHandle,
    slug: CollectionSlug,
  ): Promise<PublicCollectionView | null>;
  create(
    userId: UserId,
    input: CreateCollectionInput,
  ): Promise<Collection>;
  rename(
    id: CollectionId,
    userId: UserId,
    name: CollectionName,
  ): Promise<Collection>;
  setVisibility(
    id: CollectionId,
    userId: UserId,
    visibility: CollectionVisibility,
  ): Promise<Collection>;
  delete(id: CollectionId, userId: UserId): Promise<void>;
  setLibraryCollections(
    userId: UserId,
    libraryId: LibraryId,
    collectionIds: CollectionId[],
  ): Promise<void>;
  addLibrary(
    collectionId: CollectionId,
    libraryId: LibraryId,
  ): Promise<CollectionLibrary>;
  removeLibrary(
    collectionId: CollectionId,
    libraryId: LibraryId,
  ): Promise<void>;
  getCollectionIdsForLibrary(libraryId: LibraryId): Promise<CollectionId[]>;
}
