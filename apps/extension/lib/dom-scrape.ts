import type { DomSignals } from "@uideck/shared";

/**
 * Self-contained DOM signal collector injected into the active tab via
 * `chrome.scripting.executeScript`. Keep zero external closures inside it.
 */
export function scrapePageDomSignals(): DomSignals {
  const MAX_NAV_LINKS = 100;
  const MAX_CLASSES = 500;
  const MAX_SCRIPTS = 100;
  const MAX_TEXT = 4000;

  const title = (document.title || "").trim().slice(0, 300);

  const metaDesc = document.querySelector<HTMLMetaElement>(
    'meta[name="description"], meta[property="og:description"]',
  );
  const description = metaDesc?.content?.trim().slice(0, 2000) || null;

  let faviconUrl: string | null = null;
  const iconEl = document.querySelector<HTMLLinkElement>(
    'link[rel="icon"], link[rel="shortcut icon"], link[rel="apple-touch-icon"]',
  );
  if (iconEl?.href) {
    try {
      const parsed = new URL(iconEl.href, window.location.href);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        faviconUrl = parsed.toString();
      }
    } catch {
      faviconUrl = null;
    }
  }

  const navLinks: Array<{ text: string; href: string }> = [];
  const seenHrefs = new Set<string>();
  let hasPricingLink = false;

  const anchors = document.querySelectorAll<HTMLAnchorElement>(
    "header a[href], nav a[href], main a[href]",
  );
  for (const anchor of anchors) {
    if (navLinks.length >= MAX_NAV_LINKS) break;
    const rawHref = anchor.getAttribute("href")?.trim();
    if (!rawHref || rawHref.startsWith("#") || rawHref.startsWith("javascript:")) {
      continue;
    }
    let resolved: string;
    try {
      const parsed = new URL(rawHref, window.location.href);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") continue;
      resolved = parsed.toString();
    } catch {
      continue;
    }
    if (seenHrefs.has(resolved)) continue;
    seenHrefs.add(resolved);

    const text = (anchor.innerText || anchor.textContent || "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 200);
    if (!text) continue;

    if (/\/pricing|\/plans|\/pro\b|\bpricing\b/i.test(`${text} ${resolved}`)) {
      hasPricingLink = true;
    }

    navLinks.push({ text, href: resolved.slice(0, 2000) });
  }

  const classSet = new Set<string>();
  const elements = document.querySelectorAll("[class]");
  for (const el of elements) {
    if (classSet.size >= MAX_CLASSES) break;
    const rawClass = typeof el.className === "string" ? el.className : "";
    for (const token of rawClass.split(/\s+/)) {
      if (!token) continue;
      if (
        token.startsWith("radix-") ||
        token.startsWith("tw-") ||
        token.includes(":") ||
        token.includes("grid") ||
        token.includes("motion") ||
        token.includes("shadcn") ||
        token.includes("animate")
      ) {
        classSet.add(token.slice(0, 120));
        if (classSet.size >= MAX_CLASSES) break;
      }
    }
  }

  const scriptHints: string[] = [];
  const scripts = document.querySelectorAll<HTMLScriptElement>("script[src]");
  for (const script of scripts) {
    if (scriptHints.length >= MAX_SCRIPTS) break;
    const src = script.getAttribute("src")?.trim();
    if (!src) continue;
    scriptHints.push(src.slice(0, 200));
  }

  const visibleTextSnippet = (document.body?.innerText || "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_TEXT);

  return {
    title,
    description,
    faviconUrl,
    navLinks,
    detectedClasses: Array.from(classSet),
    scriptHints,
    hasPricingLink,
    visibleTextSnippet,
  };
}
