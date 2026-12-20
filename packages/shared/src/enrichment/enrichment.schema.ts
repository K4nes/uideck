import { z } from "zod";
import { DomSignalsSchema } from "../capture";
import {
  CategoryTagSchema,
  DomainNameSchema,
  EnrichmentFieldConfidenceSchema,
  EnrichmentMetaSchema,
  LibraryUrlSchema,
  PricingTierSchema,
  SearchKeywordSchema,
  TechStackTagSchema,
} from "../library";

export const EnrichmentInputSchema = z
  .object({
    url: LibraryUrlSchema,
    domain: DomainNameSchema,
    title: z.string().trim().min(1).max(300),
    domSignals: DomSignalsSchema,
  })
  .strict();

export type EnrichmentInput = z.infer<typeof EnrichmentInputSchema>;

export const HeuristicSignalsSchema = z.object({
  pricingHint: PricingTierSchema.nullable(),
  stackCandidates: z.array(TechStackTagSchema),
  categoryCandidates: z.array(CategoryTagSchema),
  searchKeywords: z.array(SearchKeywordSchema),
  confidence: EnrichmentFieldConfidenceSchema,
});

export type HeuristicSignals = z.infer<typeof HeuristicSignalsSchema>;

export const DecisionClassificationSchema = z.object({
  pricing: PricingTierSchema,
  stack: z.array(TechStackTagSchema),
  categories: z.array(CategoryTagSchema),
  confidence: EnrichmentFieldConfidenceSchema,
});

export type DecisionClassification = z.infer<
  typeof DecisionClassificationSchema
>;

export const KeywordFallbackResultSchema = z.object({
  pricing: PricingTierSchema,
  stack: z.array(TechStackTagSchema),
  categories: z.array(CategoryTagSchema),
  searchKeywords: z.array(SearchKeywordSchema),
});

export type KeywordFallbackResult = z.infer<
  typeof KeywordFallbackResultSchema
>;

export const EnrichmentProposalSchema = z.object({
  pricing: PricingTierSchema,
  stack: z.array(TechStackTagSchema),
  categories: z.array(CategoryTagSchema),
  searchKeywords: z.array(SearchKeywordSchema),
  meta: EnrichmentMetaSchema,
});

export type EnrichmentProposal = z.infer<typeof EnrichmentProposalSchema>;
