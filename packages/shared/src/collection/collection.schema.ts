import { z } from "zod";
import { UsernameHandleSchema } from "../identity";
import { IsoDateStringSchema, NonEmptyTrimmedStringSchema, UuidSchema } from "../kernel";
import {
  CategoryTagSchema,
  DomainNameSchema,
  LibraryIdSchema,
  LibraryUrlSchema,
  PricingTierSchema,
  TechStackTagSchema,
} from "../library";

export const CollectionIdSchema = UuidSchema;

export type CollectionId = z.infer<typeof CollectionIdSchema>;

export const CollectionNameSchema = z.string().trim().min(1).max(80);

export type CollectionName = z.infer<typeof CollectionNameSchema>;

export const CollectionSlugSchema = z
  .string()
  .min(1)
  .max(80)
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Slug must contain lowercase letters, numbers, and single hyphens",
  );

export type CollectionSlug = z.infer<typeof CollectionSlugSchema>;

export const CollectionVisibilitySchema = z.enum(["private", "public"]);

export type CollectionVisibility = z.infer<typeof CollectionVisibilitySchema>;

const SLUG_MAX_LENGTH = 80;

export function slugifyCollectionName(name: string): string {
  const slug = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, SLUG_MAX_LENGTH)
    .replace(/-+$/g, "");

  return slug.length > 0 ? slug : "collection";
}

export function visibilityToIsPublic(
  visibility: CollectionVisibility,
): boolean {
  return visibility === "public";
}

export function isPublicToVisibility(
  isPublic: boolean,
): CollectionVisibility {
  return isPublic ? "public" : "private";
}

export function formatPublicCollectionPath(
  username: string,
  slug: string,
): string {
  return `/u/${username}/${slug}`;
}

export const CollectionSchema = z.object({
  id: CollectionIdSchema,
  userId: UuidSchema,
  name: CollectionNameSchema,
  slug: CollectionSlugSchema,
  isPublic: z.boolean(),
  createdAt: IsoDateStringSchema,
});

export type Collection = z.infer<typeof CollectionSchema>;

export const CollectionLibrarySchema = z.object({
  collectionId: CollectionIdSchema,
  libraryId: LibraryIdSchema,
  addedAt: IsoDateStringSchema,
});

export type CollectionLibrary = z.infer<typeof CollectionLibrarySchema>;

export const CollectionSummarySchema = CollectionSchema.extend({
  itemCount: z.number().int().nonnegative(),
  previewScreenshots: z.array(z.url()).max(3),
});

export type CollectionSummary = z.infer<typeof CollectionSummarySchema>;

export const PublicCollectionLibraryItemSchema = z.object({
  id: LibraryIdSchema,
  url: LibraryUrlSchema,
  domain: DomainNameSchema,
  name: NonEmptyTrimmedStringSchema(160),
  screenshotUrl: z.url().nullable(),
  pricing: PricingTierSchema,
  stack: z.array(TechStackTagSchema),
  categories: z.array(CategoryTagSchema),
  addedAt: IsoDateStringSchema,
});

export type PublicCollectionLibraryItem = z.infer<
  typeof PublicCollectionLibraryItemSchema
>;

export const PublicCollectionSchema = z.object({
  id: CollectionIdSchema,
  name: CollectionNameSchema,
  slug: CollectionSlugSchema,
  isPublic: z.literal(true),
  itemCount: z.number().int().nonnegative(),
  createdAt: IsoDateStringSchema,
});

export type PublicCollection = z.infer<typeof PublicCollectionSchema>;

export const PublicCollectionViewSchema = z.object({
  username: UsernameHandleSchema,
  collection: PublicCollectionSchema,
  libraries: z.array(PublicCollectionLibraryItemSchema),
});

export type PublicCollectionView = z.infer<
  typeof PublicCollectionViewSchema
>;

export const CreateCollectionInputSchema = z.object({
  name: CollectionNameSchema,
  visibility: CollectionVisibilitySchema.default("private"),
});

export type CreateCollectionInput = z.infer<
  typeof CreateCollectionInputSchema
>;

export const RenameCollectionInputSchema = z.object({
  collectionId: CollectionIdSchema,
  name: CollectionNameSchema,
});

export type RenameCollectionInput = z.infer<
  typeof RenameCollectionInputSchema
>;

export const UpdateCollectionVisibilityInputSchema = z.object({
  collectionId: CollectionIdSchema,
  visibility: CollectionVisibilitySchema,
});

export type UpdateCollectionVisibilityInput = z.infer<
  typeof UpdateCollectionVisibilityInputSchema
>;

export const SetLibraryCollectionsInputSchema = z.object({
  libraryId: LibraryIdSchema,
  collectionIds: z.array(CollectionIdSchema).max(50),
});

export type SetLibraryCollectionsInput = z.infer<
  typeof SetLibraryCollectionsInputSchema
>;
