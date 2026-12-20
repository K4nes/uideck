import type { DomSignals } from "../capture";
import type {
  DecisionClassification,
  EnrichmentInput,
  HeuristicSignals,
  KeywordFallbackResult,
} from "./enrichment.schema";

export interface PageCrawlerPort {
  crawlPublicPage(url: string): Promise<DomSignals>;
}

export interface DomHeuristicsPort {
  extract(input: EnrichmentInput): HeuristicSignals;
}

export interface DecisionClassifierPort {
  classify(
    input: EnrichmentInput,
    heuristics: HeuristicSignals,
  ): Promise<DecisionClassification>;
}

export interface KeywordFallbackPort {
  extractFallback(
    input: EnrichmentInput,
    heuristics: HeuristicSignals,
    decision: DecisionClassification,
  ): Promise<KeywordFallbackResult>;
}
