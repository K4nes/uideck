import { describe, expect, it } from "vitest";
import { slugifyCollectionName } from "../collection";
import { mergeEnrichmentRespectingUserEdits } from "../enrichment";
import { generateReadableUsername, UsernameHandleSchema } from "../identity";
import { extractDomainName, normalizeLibraryUrl } from "../library";

describe("@uideck/shared pure domain helpers", () => {
  it("normalizes library URLs and extracts clean domains", () => {
    expect(normalizeLibraryUrl("https://WWW.ReactBits.dev/")).toBe(
      "https://www.reactbits.dev",
    );
    expect(normalizeLibraryUrl("https://coss.com/ui///")).toBe(
      "https://coss.com/ui",
    );
    expect(extractDomainName("https://www.magicui.design/docs")).toBe(
      "magicui.design",
    );
  });

  it("slugifies collection names safely", () => {
    expect(slugifyCollectionName("Hero & Shaders")).toBe("hero-shaders");
    expect(slugifyCollectionName("  SaaS / Landing   2026! ")).toBe(
      "saas-landing-2026",
    );
    expect(slugifyCollectionName("!!!")).toBe("collection");
  });

  it("generates valid readable username handles", () => {
    const handle = generateReadableUsername(() => 0.42);
    expect(UsernameHandleSchema.safeParse(handle).success).toBe(true);
    expect(handle).toMatch(/^[a-z]+-[a-z]+-\d{2}$/);
  });

  it("never overwrites user-edited fields during AI enrichment merge", () => {
    const merged = mergeEnrichmentRespectingUserEdits(
      {
        pricing: "paid",
        stack: ["Tailwind"],
        categories: ["Landing Pages"],
        searchKeywords: ["hero"],
        enrichmentMeta: {
          version: 1,
          model: null,
          sources: { pricing: "user" },
          confidence: 1,
          userEditedFields: ["pricing"],
          lastEnrichedAt: null,
          errorMessage: null,
        },
      },
      {
        pricing: "free",
        stack: ["Tailwind", "Motion"],
        categories: ["Animations"],
        searchKeywords: ["Hero", "animated background"],
        meta: {
          version: 1,
          model: "gemini-decision-2",
          sources: {
            pricing: "decision_api",
            stack: "dom_heuristic",
            categories: "decision_api",
            searchKeywords: "flash_fallback",
          },
          confidence: 0.91,
          userEditedFields: [],
          lastEnrichedAt: "2026-12-17T08:30:00.000Z",
          errorMessage: null,
        },
      },
    );

    expect(merged.pricing).toBe("paid");
    expect(merged.enrichmentMeta.sources.pricing).toBe("user");
    expect(merged.stack).toEqual(["Tailwind", "Motion"]);
    expect(merged.categories).toEqual(["Landing Pages", "Animations"]);
    expect(merged.searchKeywords).toEqual(["hero", "animated background"]);
  });
});
