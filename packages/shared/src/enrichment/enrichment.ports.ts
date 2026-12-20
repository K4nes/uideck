import type { DomSignals } from "../capture";
import type { EnrichmentInput, HeuristicSignals } from "./enrichment.schema";

export interface PageCrawlerPort {
  crawlPublicPage(url: string): Promise<DomSignals>;
}

export interface DomHeuristicsPort {
  extract(input: EnrichmentInput): HeuristicSignals;
}
