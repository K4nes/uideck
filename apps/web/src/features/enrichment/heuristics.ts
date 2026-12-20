import {
  HeuristicSignalsSchema,
  type DomSignals,
  type HeuristicSignals,
  type PricingTier,
} from "@uideck/shared";

export interface ExtractLibraryHeuristicsInput {
  url: string;
  domain: string;
  title: string;
  domSignals: DomSignals;
  headings?: readonly string[];
}

const MAX_KEYWORDS = 60;
const MAX_KEYWORD_LENGTH = 64;
const MAX_KEYWORD_WORDS = 8;

const DOMAIN_SUFFIXES = new Set([
  "com",
  "co",
  "io",
  "dev",
  "app",
  "net",
  "org",
  "ai",
  "design",
  "studio",
  "site",
  "xyz",
  "sh",
  "gg",
  "so",
  "to",
  "me",
  "uk",
  "fr",
  "de",
  "tv",
  "cc",
  "pages",
  "vercel",
]);

const STOPWORDS = new Set([
  "a",
  "an",
  "and",
  "are",
  "as",
  "at",
  "be",
  "been",
  "but",
  "by",
  "can",
  "could",
  "do",
  "does",
  "for",
  "from",
  "had",
  "has",
  "have",
  "he",
  "her",
  "his",
  "how",
  "i",
  "if",
  "in",
  "into",
  "is",
  "it",
  "its",
  "just",
  "me",
  "most",
  "my",
  "no",
  "not",
  "of",
  "on",
  "or",
  "our",
  "out",
  "over",
  "she",
  "so",
  "some",
  "such",
  "than",
  "that",
  "the",
  "their",
  "them",
  "then",
  "there",
  "these",
  "they",
  "this",
  "those",
  "to",
  "too",
  "up",
  "us",
  "very",
  "was",
  "we",
  "were",
  "what",
  "when",
  "where",
  "which",
  "who",
  "why",
  "will",
  "with",
  "would",
  "you",
  "your",
  "yours",
]);

const NAV_NOISE = new Set([
  "home",
  "docs",
  "documentation",
  "getting started",
  "introduction",
  "installation",
  "changelog",
  "blog",
  "about",
  "contact",
  "github",
  "twitter",
  "discord",
  "x",
  "sign in",
  "sign up",
  "login",
  "register",
  "privacy",
  "terms",
  "license",
  "overview",
  "guide",
  "guides",
  "learn",
  "more",
  "view all",
  "see all",
  "read more",
  "open",
  "close",
  "menu",
  "search",
  "skip to content",
  "toggle theme",
  "dark mode",
  "light mode",
  "faq",
  "frequently asked questions",
  "frequently",
  "asked",
  "questions",
]);

const PATH_NOISE = new Set([
  "components",
  "component",
  "docs",
  "doc",
  "blocks",
  "block",
  "ui",
  "primitives",
  "primitive",
  "templates",
  "template",
  "library",
  "libraries",
  "page",
  "pages",
  "index",
  "category",
  "categories",
  "tag",
  "tags",
  "collection",
  "collections",
  "section",
  "sections",
  "element",
  "elements",
  "example",
  "examples",
  "demo",
  "preview",
  "html",
]);

const UI_VOCABULARY: readonly string[] = [
  "accordion",
  "alert",
  "animated background",
  "animated text",
  "animation",
  "aurora",
  "avatar",
  "background",
  "badge",
  "bento grid",
  "blur",
  "breadcrumb",
  "button",
  "calendar",
  "carousel",
  "chart",
  "checkbox",
  "command",
  "command palette",
  "cursor",
  "dashboard",
  "date picker",
  "dialog",
  "dock",
  "drawer",
  "dropdown",
  "file upload",
  "form",
  "gallery",
  "globe",
  "gradient",
  "header",
  "hero",
  "hover effect",
  "input",
  "kanban",
  "lightbox",
  "loader",
  "loading",
  "marquee",
  "masonry",
  "modal",
  "navbar",
  "navigation",
  "notification",
  "pagination",
  "parallax",
  "particles",
  "popover",
  "pricing",
  "progress",
  "radio",
  "rating",
  "scroll",
  "select",
  "shader",
  "shimmer",
  "sidebar",
  "skeleton",
  "slider",
  "spotlight",
  "stepper",
  "switch",
  "table",
  "tabs",
  "testimonials",
  "text animation",
  "text effect",
  "text reveal",
  "theme toggle",
  "timeline",
  "toast",
  "toggle",
  "tooltip",
  "transition",
  "typography",
  "webgl",
];

const FREE_ONLY_PATTERNS: readonly RegExp[] = [
  /\bfree and open source\b/,
  /\bfree & open source\b/,
  /\b100\s?% free\b/,
  /\bcompletely free\b/,
  /\bfree forever\b/,
  /\balways free\b/,
];

const FREE_PATTERNS: readonly RegExp[] = [
  ...FREE_ONLY_PATTERNS,
  /\bmit licen[cs]e\b/,
  /\bfree to use\b/,
  /\bzero cost\b/,
  /\bno cost\b/,
];

const PAID_PHRASE_PATTERNS: readonly RegExp[] = [
  /\bbuy now\b/,
  /\bpurchase\b/,
  /\bone[- ]time payment\b/,
  /\ball[- ]access\b/,
  /\bpro licen[cs]e\b/,
  /\bget pro\b/,
  /\bupgrade to pro\b/,
  /\blifetime access\b/,
  /\badd to cart\b/,
  /\bcheckout\b/,
  /\bpaid plan\b/,
];

const PRICE_PATTERN =
  /(?:[$€£]\s?\d+(?:[.,]\d{1,2})?|\b\d+(?:[.,]\d{1,2})?\s?(?:usd|eur|gbp)\b)/i;

const PRICING_CONTEXT_PATTERN =
  /\b(?:pricing|price|pro|plan|plans|month|monthly|year|yearly|annual|lifetime|licen[cs]e|subscription|\/mo|per month|per year|one-time)\b/i;

function normalizePhrase(value: string): string {
  return value
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9\s-]/gi, " ")
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function slugToWords(segment: string): string {
  const withoutExt = segment.replace(/\.(?:html?|php|aspx?|mdx?|json)$/i, "");
  const spaced = withoutExt
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2");
  return normalizePhrase(spaced);
}

function isNoiseKeyword(normalized: string): boolean {
  if (normalized.length < 2) return true;
  if (/^v?\d+([.\s]\d+)*$/.test(normalized)) return true;
  if (NAV_NOISE.has(normalized)) return true;

  const tokens = normalized.split(" ");
  if (tokens.length === 1) {
    const token = tokens[0];
    if (STOPWORDS.has(token) || NAV_NOISE.has(token)) return true;
    return false;
  }

  const meaningful = tokens.filter(
    (token) =>
      token.length > 1 && !STOPWORDS.has(token) && !NAV_NOISE.has(token),
  );
  return meaningful.length === 0;
}

function domainRootName(domain: string): string {
  const labels = domain
    .toLowerCase()
    .replace(/^www\./, "")
    .split(".")
    .filter(Boolean);
  if (labels.length === 0) return "";
  const meaningful = labels.filter((label) => !DOMAIN_SUFFIXES.has(label));
  const chosen = meaningful.length > 0 ? meaningful : labels.slice(0, 1);
  return normalizePhrase(chosen.join(" "));
}

function splitClauses(value: string): string[] {
  return value
    .split(/[.,;:!?()|•–—]/)
    .map((clause) => normalizePhrase(clause))
    .filter((clause) => clause.length > 0);
}

function collectKeywords(input: ExtractLibraryHeuristicsInput): string[] {
  const keywords: string[] = [];
  const seen = new Set<string>();

  const add = (raw: string): void => {
    if (keywords.length >= MAX_KEYWORDS) return;
    let normalized = normalizePhrase(raw);
    if (!normalized) return;

    const tokens = normalized.split(" ");
    if (tokens.length > MAX_KEYWORD_WORDS) {
      normalized = tokens.slice(0, MAX_KEYWORD_WORDS).join(" ");
    }
    if (normalized.length > MAX_KEYWORD_LENGTH) {
      const clipped = normalized.slice(0, MAX_KEYWORD_LENGTH);
      const lastSpace = clipped.lastIndexOf(" ");
      normalized = lastSpace > 0 ? clipped.slice(0, lastSpace) : clipped;
    }

    if (seen.has(normalized)) return;
    if (isNoiseKeyword(normalized)) return;
    seen.add(normalized);
    keywords.push(normalized);
  };

  const addTokens = (value: string, minLength: number): void => {
    for (const token of normalizePhrase(value).split(" ")) {
      if (token.length < minLength) continue;
      if (STOPWORDS.has(token) || NAV_NOISE.has(token)) continue;
      add(token);
    }
  };

  const title = input.title;
  const description = input.domSignals.description ?? "";
  const headings = input.headings ?? [];
  const navLinks = input.domSignals.navLinks;
  const visibleTextSnippet = input.domSignals.visibleTextSnippet;

  add(title);
  addTokens(title, 3);

  const rootName = domainRootName(input.domain);
  add(rootName);
  addTokens(rootName, 3);

  for (const clause of splitClauses(description).slice(0, 12)) {
    add(clause);
  }

  const haystack = normalizePhrase(
    [
      title,
      description,
      headings.join(" "),
      navLinks.map((link) => link.text).join(" "),
      visibleTextSnippet,
    ].join(" "),
  );
  for (const term of UI_VOCABULARY) {
    if (haystack.includes(term)) add(term);
  }

  for (const heading of headings) {
    add(heading);
    addTokens(heading, 4);
  }

  const addPathKeywords = (pathname: string): void => {
    for (const segment of pathname.split("/")) {
      if (!segment) continue;
      if (PATH_NOISE.has(segment.toLowerCase())) continue;
      const phrase = slugToWords(segment);
      if (!phrase) continue;
      add(phrase);
      addTokens(phrase, 4);
    }
  };

  for (const link of navLinks) {
    add(link.text);
    try {
      const parsed = new URL(link.href);
      addPathKeywords(parsed.pathname);
    } catch {
      // Ignore malformed hrefs.
    }
  }

  try {
    addPathKeywords(new URL(input.url).pathname);
  } catch {
    // Ignore malformed library URL.
  }

  return keywords.slice(0, MAX_KEYWORDS);
}

function detectPricingHint(
  domSignals: DomSignals,
  title: string,
  headings: readonly string[],
): PricingTier | null {
  const description = domSignals.description ?? "";
  const navText = domSignals.navLinks.map((link) => link.text).join(" ");
  const metaHaystack = [title, description, headings.join(" "), navText]
    .join(" ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
  const fullHaystack = [metaHaystack, domSignals.visibleTextSnippet]
    .join(" ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

  const hasFreeOnly = FREE_ONLY_PATTERNS.some((pattern) =>
    pattern.test(fullHaystack),
  );
  const hasFreeSignal = FREE_PATTERNS.some((pattern) =>
    pattern.test(fullHaystack),
  );
  const hasPaidPhrase = PAID_PHRASE_PATTERNS.some((pattern) =>
    pattern.test(fullHaystack),
  );
  const hasPrice = PRICE_PATTERN.test(fullHaystack);
  const hasPricingContext =
    domSignals.hasPricingLink ||
    PRICING_CONTEXT_PATTERN.test(metaHaystack) ||
    PRICING_CONTEXT_PATTERN.test(fullHaystack);
  const hasPaidSignal = hasPaidPhrase || (hasPrice && hasPricingContext);

  if (hasPaidSignal && !hasFreeOnly) return "paid";
  if (hasFreeSignal) return "free";
  return null;
}

function computeConfidence(
  domSignals: DomSignals,
  headings: readonly string[],
  keywords: readonly string[],
  pricingHint: PricingTier | null,
): number {
  let confidence = 0.2;
  if (domSignals.title.length >= 3) confidence += 0.1;
  if ((domSignals.description ?? "").length >= 20) confidence += 0.1;
  if (headings.length > 0) confidence += 0.1;
  if (domSignals.navLinks.length > 0) confidence += 0.05;
  if (keywords.length >= 5) confidence += 0.1;
  if (keywords.length >= 15) confidence += 0.1;
  if (keywords.length >= 30) confidence += 0.05;
  if (pricingHint !== null) confidence += 0.2;

  const clamped = Math.min(1, Math.max(0, confidence));
  return Math.round(clamped * 100) / 100;
}

export function extractLibraryHeuristics(
  input: ExtractLibraryHeuristicsInput,
): HeuristicSignals {
  const headings = input.headings ?? [];
  const searchKeywords = collectKeywords(input);
  const pricingHint = detectPricingHint(
    input.domSignals,
    input.title,
    headings,
  );
  const confidence = computeConfidence(
    input.domSignals,
    headings,
    searchKeywords,
    pricingHint,
  );

  return HeuristicSignalsSchema.parse({
    pricingHint,
    stackCandidates: [],
    searchKeywords,
    confidence,
  });
}
