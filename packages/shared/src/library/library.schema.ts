import { z } from "zod";
import { DomainError } from "../kernel";
import {
  IsoDateStringSchema,
  NonEmptyTrimmedStringSchema,
  UuidSchema,
} from "../kernel";
import {
  ENRICHMENT_STATUSES,
  PRICING_TIERS,
  USER_EDITABLE_LIBRARY_FIELDS,
} from "./constants";

export const LibraryIdSchema = UuidSchema;

export type LibraryId = z.infer<typeof LibraryIdSchema>;

export const PricingTierSchema = z.enum(PRICING_TIERS);

export const EnrichmentStatusSchema = z.enum(ENRICHMENT_STATUSES);

function isHttpUrl(value: string): boolean {
  return /^https?:\/\//i.test(value);
}

export const LibraryUrlSchema = z
  .string()
  .trim()
  .pipe(z.url())
  .refine(isHttpUrl, {
    message: "Library URL must use the http or https protocol",
  });

interface ParsedHttpUrl {
  protocol: "http:" | "https:";
  host: string;
  hostname: string;
  pathname: string;
  search: string;
}

function parseHttpUrl(raw: string): ParsedHttpUrl | null {
  const trimmed = raw.trim();
  const match =
    /^([a-zA-Z][a-zA-Z0-9+.-]*):\/\/([^/?#]*)([^?#]*)(\?[^#]*)?(?:#.*)?$/.exec(
      trimmed,
    );

  if (!match) return null;

  const scheme = match[1]!.toLowerCase();
  if (scheme !== "http" && scheme !== "https") return null;

  const authority = match[2]!;
  if (!authority) return null;

  const pathname = match[3] ?? "";
  const search = match[4] ?? "";
  const hostPort = authority.includes("@")
    ? authority.slice(authority.lastIndexOf("@") + 1)
    : authority;

  if (!hostPort) return null;

  let hostname: string;
  let port = "";

  if (hostPort.startsWith("[")) {
    const closingIndex = hostPort.indexOf("]");
    if (closingIndex === -1) return null;
    hostname = hostPort.slice(1, closingIndex);
    const remainder = hostPort.slice(closingIndex + 1);
    if (remainder.startsWith(":")) {
      port = remainder.slice(1);
    } else if (remainder.length > 0) {
      return null;
    }
    hostname = `[${hostname.toLowerCase()}]`;
  } else {
    const colonIndex = hostPort.lastIndexOf(":");
    if (colonIndex !== -1) {
      hostname = hostPort.slice(0, colonIndex);
      port = hostPort.slice(colonIndex + 1);
    } else {
      hostname = hostPort;
    }
    hostname = hostname.toLowerCase();
  }

  if (!hostname) return null;
  if (port !== "" && !/^\d{1,5}$/.test(port)) return null;

  const defaultPort = scheme === "https" ? "443" : "80";
  const normalizedPort = port === defaultPort ? "" : port;
  const host = normalizedPort ? `${hostname}:${normalizedPort}` : hostname;
  const protocol = scheme === "https" ? "https:" : "http:";

  return { protocol, host, hostname, pathname, search };
}

function parseLibraryUrl(raw: string): ParsedHttpUrl {
  const validated = LibraryUrlSchema.safeParse(raw);
  if (!validated.success) {
    throw new DomainError(
      "VALIDATION_ERROR",
      "Library URL must be a valid http or https URL",
    );
  }

  const parsed = parseHttpUrl(validated.data);
  if (!parsed) {
    throw new DomainError(
      "VALIDATION_ERROR",
      "Library URL must use the http or https protocol",
    );
  }

  return parsed;
}

export function normalizeLibraryUrl(raw: string): string {
  const parsed = parseLibraryUrl(raw);
  const pathname =
    parsed.pathname.length > 1
      ? parsed.pathname.replace(/\/+$/, "")
      : parsed.pathname === "/"
        ? ""
        : parsed.pathname;

  return `${parsed.protocol}//${parsed.host}${pathname}${parsed.search}`;
}

export function extractDomainName(url: string): string {
  const parsed = parseLibraryUrl(url);
  return parsed.hostname.replace(/^www\./, "");
}

const TITLE_SEPARATOR_PATTERN = /\s+(?:—|–|-|\|)\s+|:\s+/;
const MAX_SHORT_TITLE_LENGTH = 40;

function fallbackShortTitleFromDomain(domain: string): string {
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

function compactAlphaNum(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

/**
 * Strips SEO taglines (e.g. "HextaUI — React components..." -> "HextaUI")
 * while keeping concise brand names that match the domain root.
 */
export function deriveShortLibraryTitle(
  rawTitle: string | undefined,
  domain: string,
): string {
  const fallback = fallbackShortTitleFromDomain(domain);
  const cleaned = (rawTitle ?? "").replace(/\s+/g, " ").trim();
  if (!cleaned) return fallback;

  const domainRoot = compactAlphaNum(
    domain.replace(/^www\./i, "").split(".")[0] ?? domain,
  );
  const segments = cleaned
    .split(TITLE_SEPARATOR_PATTERN)
    .map((segment) => segment.trim())
    .filter(Boolean);

  if (segments.length > 1 && domainRoot) {
    const domainMatch = segments.find((segment) => {
      const compact = compactAlphaNum(segment);
      return (
        compact.length > 0 &&
        segment.length <= MAX_SHORT_TITLE_LENGTH &&
        (compact === domainRoot ||
          compact.includes(domainRoot) ||
          domainRoot.includes(compact))
      );
    });
    if (domainMatch) return domainMatch;
  }

  const first = segments[0] ?? cleaned;
  if (first.length > 0 && first.length <= MAX_SHORT_TITLE_LENGTH) {
    return first;
  }

  return fallback;
}

export const DomainNameSchema = z
  .string()
  .trim()
  .transform((value) => value.toLowerCase().replace(/^www\./, ""))
  .pipe(
    z
      .string()
      .min(1)
      .max(253)
      .regex(
        /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/,
        "Domain name must be a valid hostname",
      ),
  );

export type DomainName = z.infer<typeof DomainNameSchema>;

export const TechStackTagSchema = z.string().trim().min(1).max(40);

export type TechStackTag = z.infer<typeof TechStackTagSchema>;

export const CategoryTagSchema = z
  .string()
  .transform((value) => value.replace(/\s+/g, " ").trim())
  .pipe(z.string().min(1).max(40));

export type CategoryTag = z.infer<typeof CategoryTagSchema>;

export const SearchKeywordSchema = z
  .string()
  .transform((value) => value.trim().toLowerCase())
  .pipe(z.string().min(1).max(64));

export type SearchKeyword = z.infer<typeof SearchKeywordSchema>;

export const PersonalNoteSchema = z.string().max(4000).nullable();

export type PersonalNote = z.infer<typeof PersonalNoteSchema>;

export const EnrichmentFieldSourceSchema = z.enum([
  "dom_heuristic",
  "user",
]);

export type EnrichmentFieldSource = z.infer<
  typeof EnrichmentFieldSourceSchema
>;

export const EnrichmentFieldConfidenceSchema = z.number().min(0).max(1);

export type EnrichmentFieldConfidence = z.infer<
  typeof EnrichmentFieldConfidenceSchema
>;

export const EnrichmentSourcesSchema = z.object({
  pricing: EnrichmentFieldSourceSchema.optional(),
  stack: EnrichmentFieldSourceSchema.optional(),
  categories: EnrichmentFieldSourceSchema.optional(),
  searchKeywords: EnrichmentFieldSourceSchema.optional(),
});

export type EnrichmentSources = z.infer<typeof EnrichmentSourcesSchema>;

export const EnrichmentMetaSchema = z.object({
  version: z.number().int().positive(),
  model: z.string().trim().min(1).max(120).nullable(),
  sources: EnrichmentSourcesSchema,
  confidence: EnrichmentFieldConfidenceSchema,
  userEditedFields: z.array(z.enum(USER_EDITABLE_LIBRARY_FIELDS)).default([]),
  lastEnrichedAt: IsoDateStringSchema.nullable(),
  errorMessage: z.string().max(1000).nullable(),
});

export type EnrichmentMeta = z.infer<typeof EnrichmentMetaSchema>;

export const LibrarySchema = z.object({
  id: LibraryIdSchema,
  userId: UuidSchema,
  url: LibraryUrlSchema,
  domain: DomainNameSchema,
  name: NonEmptyTrimmedStringSchema(160),
  screenshotUrl: z.url().nullable(),
  pricing: PricingTierSchema,
  stack: z.array(TechStackTagSchema),
  categories: z.array(CategoryTagSchema),
  searchKeywords: z.array(SearchKeywordSchema),
  personalNote: PersonalNoteSchema,
  enrichmentStatus: EnrichmentStatusSchema,
  enrichmentMeta: EnrichmentMetaSchema.nullable(),
  createdAt: IsoDateStringSchema,
});

export type Library = z.infer<typeof LibrarySchema>;

export const LibraryWithCollectionsSchema = LibrarySchema.extend({
  collectionIds: z.array(UuidSchema),
});

export type LibraryWithCollections = z.infer<
  typeof LibraryWithCollectionsSchema
>;

export const CreateLibraryInputSchema = z.object({
  url: LibraryUrlSchema,
  name: NonEmptyTrimmedStringSchema(160).optional(),
  screenshotUrl: z.url().nullable().optional(),
  pricing: PricingTierSchema.optional(),
  stack: z.array(TechStackTagSchema).default([]),
  categories: z.array(CategoryTagSchema).default([]),
  personalNote: PersonalNoteSchema.optional(),
  collectionIds: z.array(UuidSchema).default([]),
});

export type CreateLibraryInput = z.infer<typeof CreateLibraryInputSchema>;

export const UpdateLibraryInputSchema = z
  .object({
    name: NonEmptyTrimmedStringSchema(160).optional(),
    url: LibraryUrlSchema.optional(),
    pricing: PricingTierSchema.optional(),
    stack: z.array(TechStackTagSchema).optional(),
    categories: z.array(CategoryTagSchema).optional(),
    personalNote: PersonalNoteSchema.optional(),
  })
  .refine((value) => Object.values(value).some((field) => field !== undefined), {
    message: "At least one library field must be provided",
  });

export type UpdateLibraryInput = z.infer<typeof UpdateLibraryInputSchema>;

export const LibraryFilterQuerySchema = z.object({
  pricing: PricingTierSchema.optional(),
  category: CategoryTagSchema.optional(),
  collectionId: UuidSchema.optional(),
  search: z.string().trim().min(1).max(200).optional(),
});

export type LibraryFilterQuery = z.infer<typeof LibraryFilterQuerySchema>;

export const LibrarySearchHitSchema = z.object({
  id: LibraryIdSchema,
  name: NonEmptyTrimmedStringSchema(160),
  url: LibraryUrlSchema,
  domain: DomainNameSchema,
  screenshotUrl: z.url().nullable(),
  pricing: PricingTierSchema,
  categories: z.array(CategoryTagSchema),
  score: z.number().nonnegative().optional(),
});

export type LibrarySearchHit = z.infer<typeof LibrarySearchHitSchema>;

export const LibraryCardViewSchema = z.object({
  id: LibraryIdSchema,
  name: NonEmptyTrimmedStringSchema(160),
  url: LibraryUrlSchema,
  domain: DomainNameSchema,
  screenshotUrl: z.url().nullable(),
  pricing: PricingTierSchema,
  stack: z.array(TechStackTagSchema),
  categories: z.array(CategoryTagSchema),
  collectionIds: z.array(UuidSchema),
  enrichmentStatus: EnrichmentStatusSchema,
  createdAt: IsoDateStringSchema,
});

export type LibraryCardView = z.infer<typeof LibraryCardViewSchema>;
