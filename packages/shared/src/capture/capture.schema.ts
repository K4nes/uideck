import { z } from "zod";
import { IsoDateStringSchema, NonEmptyTrimmedStringSchema, UuidSchema } from "../kernel";
import {
  CategoryTagSchema,
  EnrichmentStatusSchema,
  LibraryIdSchema,
  LibraryUrlSchema,
  PersonalNoteSchema,
  PricingTierSchema,
} from "../library";
import {
  CAPTURE_SOURCES,
  DEFAULT_EXTENSION_TOKEN_SCOPES,
  TOKEN_SCOPES,
} from "./constants";

export const ExtensionTokenIdSchema = UuidSchema;

export type ExtensionTokenId = z.infer<typeof ExtensionTokenIdSchema>;

export const TokenScopeSchema = z.enum(TOKEN_SCOPES);

export type TokenScope = z.infer<typeof TokenScopeSchema>;

export const CaptureSourceSchema = z.enum(CAPTURE_SOURCES);

export type CaptureSource = z.infer<typeof CaptureSourceSchema>;

export const ExtensionTokenLabelSchema = z.string().trim().min(1).max(60);

export type ExtensionTokenLabel = z.infer<typeof ExtensionTokenLabelSchema>;

export const ScreenshotDataUrlSchema = z
  .string()
  .max(15_000_000)
  .refine(
    (value) => {
      const match = /^data:image\/(png|jpeg|webp);base64,/.exec(value);
      if (!match) return false;
      const payload = value.slice(match[0].length);
      return payload.length > 0 && /^[A-Za-z0-9+/]+={0,2}$/.test(payload);
    },
    {
      message:
        "Screenshot must be a base64-encoded PNG, JPEG, or WebP data URL",
    },
  );

export type ScreenshotDataUrl = z.infer<typeof ScreenshotDataUrlSchema>;

export const DomNavLinkSchema = z.object({
  text: z.string().trim().min(1).max(200),
  href: z.string().trim().min(1).max(2000),
});

export type DomNavLink = z.infer<typeof DomNavLinkSchema>;

export const DomSignalsSchema = z.object({
  title: z.string().max(300),
  description: z.string().max(2000).nullable(),
  faviconUrl: z.url().nullable(),
  navLinks: z.array(DomNavLinkSchema).max(100),
  detectedClasses: z.array(z.string().max(120)).max(500),
  scriptHints: z.array(z.string().max(200)).max(100),
  hasPricingLink: z.boolean(),
  visibleTextSnippet: z.string().max(4000),
});

export type DomSignals = z.infer<typeof DomSignalsSchema>;

export const CapturePayloadSchema = z.object({
  url: LibraryUrlSchema,
  title: NonEmptyTrimmedStringSchema(200),
  screenshotDataUrl: ScreenshotDataUrlSchema.optional(),
  domSignals: DomSignalsSchema.optional(),
  collectionIds: z.array(UuidSchema).default([]),
  personalNote: PersonalNoteSchema.optional(),
  pricing: PricingTierSchema.optional(),
  categories: z.array(CategoryTagSchema).max(12).optional(),
  source: CaptureSourceSchema.default("extension"),
});

export type CapturePayload = z.infer<typeof CapturePayloadSchema>;

export const MintExtensionTokenInputSchema = z.object({
  label: ExtensionTokenLabelSchema,
  scopes: z
    .array(TokenScopeSchema)
    .min(1)
    .refine((scopes) => new Set(scopes).size === scopes.length, {
      message: "Scopes must be unique",
    })
    .default([...DEFAULT_EXTENSION_TOKEN_SCOPES]),
});

export type MintExtensionTokenInput = z.infer<
  typeof MintExtensionTokenInputSchema
>;

export const ExtensionTokenRecordSchema = z.object({
  id: ExtensionTokenIdSchema,
  userId: UuidSchema,
  tokenHash: z.string().trim().min(1).max(256),
  label: ExtensionTokenLabelSchema,
  scopes: z.array(TokenScopeSchema),
  lastUsedAt: IsoDateStringSchema.nullable(),
  revokedAt: IsoDateStringSchema.nullable(),
  createdAt: IsoDateStringSchema,
});

export type ExtensionTokenRecord = z.infer<
  typeof ExtensionTokenRecordSchema
>;

export const ExtensionTokenSummarySchema = ExtensionTokenRecordSchema.omit({
  tokenHash: true,
});

export type ExtensionTokenSummary = z.infer<
  typeof ExtensionTokenSummarySchema
>;

export const MintedExtensionTokenSchema = z.object({
  token: ExtensionTokenSummarySchema,
  plainTextToken: z.string().min(1),
});

export type MintedExtensionToken = z.infer<
  typeof MintedExtensionTokenSchema
>;

export const CaptureResultSchema = z.object({
  libraryId: LibraryIdSchema,
  enrichmentStatus: EnrichmentStatusSchema,
  created: z.boolean(),
});

export type CaptureResult = z.infer<typeof CaptureResultSchema>;
