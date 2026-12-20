import { load } from "cheerio";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import {
  DomSignalsSchema,
  type DomNavLink,
  type DomSignals,
} from "@uideck/shared";
import { isPublicHttpUrl } from "@/lib/screenshot";

const MAX_HTML_BYTES = 1_500_000;
const FETCH_TIMEOUT_MS = 6_000;
const MAX_REDIRECTS = 3;
const MAX_NAV_LINKS = 100;
const MAX_TEXT_SNIPPET = 4000;
const MAX_SECONDARY_PAGES = 2;
const MAX_HEADINGS = 80;
const USER_AGENT = "UIDeckBot/0.1 (+https://uideck.app)";
const ACCEPT_HEADER = "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8";

const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);

const PRICING_PATTERN = /\/pricing|\/plans|\/pro\b|\/license|\bpricing\b/i;

const SECONDARY_PATH_PRIORITY = [
  "components",
  "docs",
  "blocks",
  "ui",
  "primitives",
  "templates",
] as const;

const IGNORED_PATH_SEGMENTS = new Set([
  "login",
  "logout",
  "signin",
  "signup",
  "sign-in",
  "sign-up",
  "auth",
  "register",
  "blog",
]);

export interface CrawlResult {
  domSignals: DomSignals;
  headings: string[];
  fetchedPagesCount: number;
  crawlSucceeded: boolean;
  usedExtensionSignals: boolean;
}

interface ParsedPage {
  signals: DomSignals;
  headings: string[];
  links: string[];
}

function cleanText(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function clamp(value: string, max: number): string {
  return value.length > max ? value.slice(0, max) : value;
}

function parseIpv4(address: string): number[] | null {
  const parts = address.split(".");
  if (parts.length !== 4) return null;
  const octets: number[] = [];
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const value = Number(part);
    if (value > 255) return null;
    octets.push(value);
  }
  return octets;
}

function expandIpv6(address: string): number[] | null {
  const lower = address.toLowerCase().split("%")[0] ?? "";
  const halves = lower.split("::");
  if (halves.length > 2) return null;

  const parseGroups = (part: string): number[] | null => {
    if (!part) return [];
    const groups: number[] = [];
    for (const group of part.split(":")) {
      if (group.includes(".")) {
        const v4 = parseIpv4(group);
        if (!v4) return null;
        groups.push((v4[0] << 8) | v4[1], (v4[2] << 8) | v4[3]);
        continue;
      }
      if (!/^[0-9a-f]{1,4}$/.test(group)) return null;
      groups.push(Number.parseInt(group, 16));
    }
    return groups;
  };

  const head = parseGroups(halves[0] ?? "");
  const tail = halves.length === 2 ? parseGroups(halves[1] ?? "") : [];
  if (!head || !tail) return null;

  if (halves.length === 2) {
    const missing = 8 - head.length - tail.length;
    if (missing < 0) return null;
    return [
      ...head,
      ...Array.from({ length: missing }, () => 0),
      ...tail,
    ];
  }
  return head.length === 8 ? head : null;
}

function isPrivateIpAddress(address: string): boolean {
  const family = isIP(address);

  if (family === 4) {
    const octets = parseIpv4(address);
    if (!octets) return true;
    const a = octets[0];
    const b = octets[1];
    if (a === 0 || a === 10 || a === 127 || a >= 224) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    return false;
  }

  if (family === 6) {
    const groups = expandIpv6(address);
    if (!groups) return true;
    const first = groups[0];
    const ipv4MappedPrefix = groups.slice(0, 5).every((group) => group === 0);
    if (ipv4MappedPrefix && groups[5] === 0xffff) {
      const v4 = [
        groups[6] >> 8,
        groups[6] & 0xff,
        groups[7] >> 8,
        groups[7] & 0xff,
      ].join(".");
      return isPrivateIpAddress(v4);
    }
    if ((first & 0xfe00) === 0xfc00) return true;
    if ((first & 0xffc0) === 0xfe80) return true;
    if ((first & 0xff00) === 0xff00) return true;
    if (first === 0) return true;
    return false;
  }

  return true;
}

function validateCrawlUrl(raw: string): URL | null {
  if (!isPublicHttpUrl(raw)) return null;
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    return null;
  }
  if (parsed.username || parsed.password) return null;
  const hostname = parsed.hostname.toLowerCase();
  if (hostname.startsWith("[")) return null;
  if (isIP(hostname) !== 0 && isPrivateIpAddress(hostname)) return null;
  return parsed;
}

async function resolvePublicUrl(raw: string): Promise<URL | null> {
  const parsed = validateCrawlUrl(raw);
  if (!parsed) return null;
  const hostname = parsed.hostname.toLowerCase();
  if (isIP(hostname) !== 0) {
    return isPrivateIpAddress(hostname) ? null : parsed;
  }
  try {
    const records = await lookup(hostname, { all: true });
    if (records.length === 0) return null;
    const allPublic = records.every(
      (record) => !isPrivateIpAddress(record.address),
    );
    return allPublic ? parsed : null;
  } catch {
    return null;
  }
}

async function cancelBody(res: Response): Promise<void> {
  try {
    await res.body?.cancel();
  } catch {
    // Body already consumed or errored.
  }
}

async function readHtmlBody(res: Response): Promise<string | null> {
  const contentLength = Number(res.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > MAX_HTML_BYTES) {
    await cancelBody(res);
    return null;
  }

  if (!res.body) {
    const text = await res.text();
    return text.length === 0 ? null : clamp(text, MAX_HTML_BYTES);
  }

  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (total < MAX_HTML_BYTES) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value || value.byteLength === 0) continue;
      const remaining = MAX_HTML_BYTES - total;
      if (value.byteLength > remaining) {
        chunks.push(value.subarray(0, remaining));
        total += remaining;
        try {
          await reader.cancel();
        } catch {
          // Stream already closed.
        }
        break;
      }
      chunks.push(value);
      total += value.byteLength;
    }
  } catch {
    // Keep whatever was read before the stream failed.
  } finally {
    try {
      reader.releaseLock();
    } catch {
      // Lock already released.
    }
  }

  if (total === 0) return null;
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder("utf-8", { fatal: false }).decode(merged);
}

async function fetchPublicHtml(
  startUrl: string,
): Promise<{ html: string; finalUrl: string } | null> {
  let currentUrl = startUrl;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    const parsed = await resolvePublicUrl(currentUrl);
    if (!parsed) return null;

    let res: Response;
    try {
      res = await fetch(parsed.toString(), {
        redirect: "manual",
        headers: { "User-Agent": USER_AGENT, Accept: ACCEPT_HEADER },
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      });
    } catch {
      return null;
    }

    if (REDIRECT_STATUSES.has(res.status)) {
      const location = res.headers.get("location");
      await cancelBody(res);
      if (!location || hop === MAX_REDIRECTS) return null;
      try {
        currentUrl = new URL(location, parsed).toString();
      } catch {
        return null;
      }
      continue;
    }

    if (!res.ok) {
      await cancelBody(res);
      return null;
    }

    const contentType = (res.headers.get("content-type") ?? "").toLowerCase();
    if (
      !contentType.includes("text/html") &&
      !contentType.includes("application/xhtml+xml")
    ) {
      await cancelBody(res);
      return null;
    }

    const html = await readHtmlBody(res);
    if (!html) return null;
    return { html, finalUrl: parsed.toString() };
  }

  return null;
}

function resolveHttpUrl(href: string, baseUrl: string): string | null {
  try {
    const resolved = new URL(href, baseUrl);
    if (resolved.protocol !== "http:" && resolved.protocol !== "https:") {
      return null;
    }
    return resolved.toString();
  } catch {
    return null;
  }
}

function dedupeNavLinks(links: readonly DomNavLink[]): DomNavLink[] {
  const seen = new Set<string>();
  const result: DomNavLink[] = [];
  for (const link of links) {
    const text = clamp(cleanText(link.text), 200);
    const href = clamp(link.href.trim(), 2000);
    if (!text || !href) continue;
    const key = `${href}::${text.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    result.push({ text, href });
    if (result.length >= MAX_NAV_LINKS) break;
  }
  return result;
}

function parseHtml(html: string, pageUrl: string): ParsedPage {
  const $ = load(html);

  const title = clamp(
    cleanText($("title").first().text()) ||
      cleanText($('meta[property="og:title"]').first().attr("content") ?? "") ||
      cleanText($("h1").first().text()),
    300,
  );

  const descriptionRaw =
    cleanText($('meta[name="description"]').first().attr("content") ?? "") ||
    cleanText(
      $('meta[property="og:description"]').first().attr("content") ?? "",
    );
  const description = descriptionRaw ? clamp(descriptionRaw, 2000) : null;

  const faviconHref = $('link[rel~="icon"]').first().attr("href") ?? "";
  const faviconUrl = faviconHref
    ? resolveHttpUrl(faviconHref, pageUrl)
    : null;

  const headings: string[] = [];
  const seenHeadings = new Set<string>();
  $("h1, h2, h3").each((_, element) => {
    const text = cleanText($(element).text());
    if (!text) return;
    const key = text.toLowerCase();
    if (seenHeadings.has(key)) return;
    seenHeadings.add(key);
    headings.push(clamp(text, 300));
  });

  const navLinks: DomNavLink[] = [];
  const seenLinks = new Set<string>();
  $('header a, nav a, [role="navigation"] a, aside a, main a').each(
    (_, element) => {
      if (navLinks.length >= MAX_NAV_LINKS) return;
      const $el = $(element);
      const text = cleanText($el.text());
      const hrefRaw = $el.attr("href") ?? "";
      if (!text || !hrefRaw) return;
      const href = resolveHttpUrl(hrefRaw, pageUrl);
      if (!href) return;
      const key = `${href}::${text.toLowerCase()}`;
      if (seenLinks.has(key)) return;
      seenLinks.add(key);
      navLinks.push({ text: clamp(text, 200), href: clamp(href, 2000) });
    },
  );

  const links: string[] = [];
  const seenAllLinks = new Set<string>();
  $("a[href]").each((_, element) => {
    const hrefRaw = $(element).attr("href") ?? "";
    if (!hrefRaw || hrefRaw.startsWith("#")) return;
    const href = resolveHttpUrl(hrefRaw, pageUrl);
    if (!href || seenAllLinks.has(href)) return;
    seenAllLinks.add(href);
    links.push(href);
  });

  const hasPricingLink =
    navLinks.some(
      (link) => PRICING_PATTERN.test(link.href) || PRICING_PATTERN.test(link.text),
    ) ||
    links.some((href) => PRICING_PATTERN.test(href));

  const $textDoc = load(html);
  $textDoc("script, style, noscript, svg, template").remove();
  const $textBody = $textDoc("body");
  const visibleTextSnippet = clamp(
    cleanText($textBody.length > 0 ? $textBody.text() : $textDoc.root().text()),
    MAX_TEXT_SNIPPET,
  );

  const signals = buildSafeDomSignals({
    title,
    description,
    faviconUrl,
    navLinks,
    detectedClasses: [],
    scriptHints: [],
    hasPricingLink,
    visibleTextSnippet,
  });

  return { signals, headings, links };
}

function buildSafeDomSignals(candidate: DomSignals): DomSignals {
  const safe: DomSignals = {
    title: clamp(cleanText(candidate.title), 300),
    description: candidate.description
      ? clamp(cleanText(candidate.description), 2000)
      : null,
    faviconUrl: candidate.faviconUrl ? candidate.faviconUrl : null,
    navLinks: dedupeNavLinks(candidate.navLinks),
    detectedClasses: candidate.detectedClasses
      .slice(0, 500)
      .map((value) => clamp(cleanText(value), 120))
      .filter((value) => value.length > 0),
    scriptHints: candidate.scriptHints
      .slice(0, 100)
      .map((value) => clamp(cleanText(value), 200))
      .filter((value) => value.length > 0),
    hasPricingLink: candidate.hasPricingLink,
    visibleTextSnippet: clamp(
      cleanText(candidate.visibleTextSnippet),
      MAX_TEXT_SNIPPET,
    ),
  };

  const parsed = DomSignalsSchema.safeParse(safe);
  if (parsed.success) return parsed.data;

  return DomSignalsSchema.parse({
    title: safe.title,
    description: safe.description,
    faviconUrl: null,
    navLinks: safe.navLinks,
    detectedClasses: [],
    scriptHints: [],
    hasPricingLink: safe.hasPricingLink,
    visibleTextSnippet: safe.visibleTextSnippet,
  });
}

function emptyDomSignals(): DomSignals {
  return buildSafeDomSignals({
    title: "",
    description: null,
    faviconUrl: null,
    navLinks: [],
    detectedClasses: [],
    scriptHints: [],
    hasPricingLink: false,
    visibleTextSnippet: "",
  });
}

function selectSecondaryCandidates(
  homepageUrl: string,
  links: readonly string[],
): string[] {
  let origin: string;
  let homeKey: string;
  try {
    const home = new URL(homepageUrl);
    origin = home.origin;
    homeKey = `${home.origin}${home.pathname.replace(/\/+$/, "")}`;
  } catch {
    return [];
  }

  const scored: { url: string; priority: number; depth: number }[] = [];
  const seen = new Set<string>([homeKey]);

  for (const raw of links) {
    let parsed: URL;
    try {
      parsed = new URL(raw);
    } catch {
      continue;
    }
    if (parsed.origin !== origin) continue;
    if (parsed.hash) continue;

    const segments = parsed.pathname
      .split("/")
      .map((segment) => segment.toLowerCase())
      .filter(Boolean);
    if (segments.length === 0) continue;

    const first = segments[0];
    const priority = SECONDARY_PATH_PRIORITY.indexOf(
      first as (typeof SECONDARY_PATH_PRIORITY)[number],
    );
    if (priority === -1) continue;
    if (segments.some((segment) => IGNORED_PATH_SEGMENTS.has(segment))) {
      continue;
    }

    const normalized = `${parsed.origin}${parsed.pathname.replace(/\/+$/, "")}${parsed.search}`;
    if (seen.has(normalized)) continue;
    seen.add(normalized);
    scored.push({ url: parsed.toString(), priority, depth: segments.length });
  }

  scored.sort((a, b) => a.priority - b.priority || a.depth - b.depth);
  return scored.slice(0, MAX_SECONDARY_PAGES).map((entry) => entry.url);
}

function mergeSecondaryPages(
  base: ParsedPage,
  secondary: readonly ParsedPage[],
): ParsedPage {
  const headings: string[] = [...base.headings];
  const seenHeadings = new Set(headings.map((value) => value.toLowerCase()));
  for (const page of secondary) {
    for (const heading of page.headings) {
      if (headings.length >= MAX_HEADINGS) break;
      const key = heading.toLowerCase();
      if (seenHeadings.has(key)) continue;
      seenHeadings.add(key);
      headings.push(heading);
    }
  }

  const navLinks = dedupeNavLinks([
    ...base.signals.navLinks,
    ...secondary.flatMap((page) => page.signals.navLinks),
  ]);

  const hasPricingLink =
    base.signals.hasPricingLink ||
    secondary.some((page) => page.signals.hasPricingLink);

  const textParts = [
    base.signals.visibleTextSnippet,
    ...secondary.map((page) => page.signals.visibleTextSnippet),
  ].filter(Boolean);
  const visibleTextSnippet = clamp(
    cleanText(textParts.join(" ")),
    MAX_TEXT_SNIPPET,
  );

  const signals = buildSafeDomSignals({
    ...base.signals,
    navLinks,
    hasPricingLink,
    visibleTextSnippet,
  });

  return { signals, headings, links: base.links };
}

function mergeExtensionSignals(
  base: DomSignals,
  extension: DomSignals | undefined,
): DomSignals {
  if (!extension) return base;

  const navLinks = dedupeNavLinks([...base.navLinks, ...extension.navLinks]);
  const title = base.title || extension.title;
  const description = base.description ?? extension.description;
  const faviconUrl = base.faviconUrl ?? extension.faviconUrl;
  const visibleTextSnippet = clamp(
    cleanText([base.visibleTextSnippet, extension.visibleTextSnippet].join(" ")),
    MAX_TEXT_SNIPPET,
  );

  return buildSafeDomSignals({
    title,
    description,
    faviconUrl,
    navLinks,
    detectedClasses: extension.detectedClasses,
    scriptHints: extension.scriptHints,
    hasPricingLink: base.hasPricingLink || extension.hasPricingLink,
    visibleTextSnippet,
  });
}

export async function crawlPublicLibraryPage(
  url: string,
  extensionSignals?: DomSignals,
): Promise<CrawlResult> {
  let fetchedPagesCount = 0;
  let homepage: ParsedPage | null = null;

  const homepageFetch = await fetchPublicHtml(url);
  if (homepageFetch) {
    homepage = parseHtml(homepageFetch.html, homepageFetch.finalUrl);
    fetchedPagesCount = 1;
  }

  let mergedPage: ParsedPage | null = homepage;
  if (homepage && homepageFetch) {
    const candidates = selectSecondaryCandidates(
      homepageFetch.finalUrl,
      homepage.links,
    );
    if (candidates.length > 0) {
      const settled = await Promise.allSettled(
        candidates.map(async (candidate) => {
          const fetched = await fetchPublicHtml(candidate);
          if (!fetched) return null;
          return parseHtml(fetched.html, fetched.finalUrl);
        }),
      );
      const secondary: ParsedPage[] = [];
      for (const outcome of settled) {
        if (outcome.status === "fulfilled" && outcome.value) {
          secondary.push(outcome.value);
          fetchedPagesCount += 1;
        }
      }
      if (secondary.length > 0) {
        mergedPage = mergeSecondaryPages(homepage, secondary);
      }
    }
  }

  const crawlSucceeded = homepage !== null;
  const usedExtensionSignals = extensionSignals !== undefined;

  const baseSignals = mergedPage ? mergedPage.signals : emptyDomSignals();
  const domSignals = mergeExtensionSignals(baseSignals, extensionSignals);

  return {
    domSignals,
    headings: mergedPage ? mergedPage.headings : [],
    fetchedPagesCount,
    crawlSucceeded,
    usedExtensionSignals,
  };
}
