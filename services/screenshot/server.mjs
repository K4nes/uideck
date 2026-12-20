import { timingSafeEqual } from "node:crypto";
import { lookup } from "node:dns/promises";
import http from "node:http";
import { isIP } from "node:net";
import { chromium } from "playwright";

const PORT = Number(process.env.PORT || 3100);
const HOST = process.env.HOST || "0.0.0.0";
const API_KEY = process.env.SCREENSHOT_API_KEY?.trim() || "";
const MAX_CONCURRENCY = Math.max(1, Number(process.env.MAX_CONCURRENCY || 2));
const MAX_QUEUE = Math.max(1, Number(process.env.MAX_QUEUE || 10));
const VIEWPORT = { width: 1440, height: 900 };
const GOTO_TIMEOUT_MS = Math.max(2000, Number(process.env.GOTO_TIMEOUT_MS || 8000));
const LOAD_SETTLE_MS = Math.max(0, Number(process.env.LOAD_SETTLE_MS || 2500));
const EXTRA_SETTLE_MS = Math.max(0, Number(process.env.EXTRA_SETTLE_MS || 400));

if (!API_KEY) {
  console.error("Missing required env var: SCREENSHOT_API_KEY");
  process.exit(1);
}

const API_KEY_BUFFER = Buffer.from(API_KEY);

/** @type {import("playwright").Browser | null} */
let browserInstance = null;
/** @type {Promise<import("playwright").Browser> | null} */
let browserLaunching = null;

let activeCount = 0;
/** @type {Array<() => void>} */
const waiters = [];

function isPrivateIpv4(ip) {
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
  if (a === 169 && b === 254) return true; // link-local / cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 198 && (b === 18 || b === 19)) return true; // benchmarking
  if (a >= 224) return true; // multicast / reserved
  return false;
}

function isPrivateIpv6(ip) {
  const normalized = ip.toLowerCase();
  if (normalized === "::" || normalized === "::1") return true;
  if (normalized.startsWith("::ffff:")) {
    const v4 = normalized.slice(7);
    return isIP(v4) === 4 ? isPrivateIpv4(v4) : true;
  }
  if (normalized.startsWith("fc") || normalized.startsWith("fd")) return true; // ULA
  if (/^fe[89ab]/.test(normalized)) return true; // link-local fe80::/10
  if (normalized.startsWith("ff")) return true; // multicast
  return false;
}

function isBlockedIp(ip) {
  const family = isIP(ip);
  if (family === 4) return isPrivateIpv4(ip);
  if (family === 6) return isPrivateIpv6(ip);
  return true;
}

function isBlockedHostnameLiteral(hostname) {
  const lower = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    lower === "localhost" ||
    lower === "0.0.0.0" ||
    lower.endsWith(".localhost") ||
    lower.endsWith(".local") ||
    lower.endsWith(".internal")
  ) {
    return true;
  }
  if (isIP(lower) !== 0) {
    return isBlockedIp(lower);
  }
  return !lower.includes(".");
}

async function assertPublicHttpUrl(rawUrl, cache) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { ok: false, reason: "Invalid URL" };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { ok: false, reason: "Only http and https URLs are allowed" };
  }

  const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (cache?.has(hostname)) {
    return cache.get(hostname);
  }

  let result;
  if (isBlockedHostnameLiteral(hostname)) {
    result = { ok: false, reason: "Private or local hosts are not allowed" };
  } else if (isIP(hostname) !== 0) {
    result = isBlockedIp(hostname)
      ? { ok: false, reason: "Private IP addresses are not allowed" }
      : { ok: true, url: parsed.toString() };
  } else {
    try {
      const addresses = await lookup(hostname, { all: true, verbatim: true });
      if (addresses.length === 0 || addresses.some((entry) => isBlockedIp(entry.address))) {
        result = { ok: false, reason: "Host resolves to a private or unreachable address" };
      } else {
        result = { ok: true, url: parsed.toString() };
      }
    } catch {
      result = { ok: false, reason: "Failed to resolve hostname" };
    }
  }

  if (cache) cache.set(hostname, result);
  return result;
}

function isAuthorized(req) {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) return false;
  const token = Buffer.from(header.slice(7).trim());
  if (token.length !== API_KEY_BUFFER.length) return false;
  return timingSafeEqual(token, API_KEY_BUFFER);
}

function sendJson(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(payload),
    "Cache-Control": "no-store",
  });
  res.end(payload);
}

async function getBrowser() {
  if (browserInstance && browserInstance.isConnected()) {
    return browserInstance;
  }
  if (!browserLaunching) {
    browserLaunching = chromium
      .launch({
        headless: true,
        args: [
          "--no-sandbox",
          "--disable-setuid-sandbox",
          "--disable-dev-shm-usage",
          "--disable-gpu",
          "--disable-background-networking",
        ],
      })
      .then((instance) => {
        browserInstance = instance;
        instance.on("disconnected", () => {
          if (browserInstance === instance) browserInstance = null;
        });
        return instance;
      })
      .finally(() => {
        browserLaunching = null;
      });
  }
  return browserLaunching;
}

async function acquireSlot() {
  if (activeCount < MAX_CONCURRENCY) {
    activeCount += 1;
    return true;
  }
  if (waiters.length >= MAX_QUEUE) {
    return false;
  }
  await new Promise((resolve) => waiters.push(resolve));
  activeCount += 1;
  return true;
}

function releaseSlot() {
  activeCount = Math.max(0, activeCount - 1);
  const next = waiters.shift();
  if (next) next();
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function capturePage(targetUrl, format) {
  const browser = await getBrowser();
  const context = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: 1,
    colorScheme: "dark",
    reducedMotion: "reduce",
    ignoreHTTPSErrors: false,
    javaScriptEnabled: true,
    userAgent:
      "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/135.0.0.0 Safari/537.36 UIDeckScreenshot/0.1",
  });

  const dnsCache = new Map();

  try {
    await context.route("**/*", async (route) => {
      const requestUrl = route.request().url();
      if (requestUrl.startsWith("data:") || requestUrl.startsWith("blob:")) {
        await route.continue();
        return;
      }
      const check = await assertPublicHttpUrl(requestUrl, dnsCache);
      if (!check.ok) {
        await route.abort("blockedbyclient");
        return;
      }
      await route.continue();
    });

    const page = await context.newPage();
    page.setDefaultTimeout(GOTO_TIMEOUT_MS);

    await page.goto(targetUrl, {
      waitUntil: "domcontentloaded",
      timeout: GOTO_TIMEOUT_MS,
    });

    if (LOAD_SETTLE_MS > 0) {
      await Promise.race([
        page.waitForLoadState("load", { timeout: LOAD_SETTLE_MS }).catch(() => {}),
        delay(LOAD_SETTLE_MS),
      ]);
    }

    await Promise.race([
      page.evaluate(() => document.fonts?.ready).catch(() => {}),
      delay(1000),
    ]);

    if (EXTRA_SETTLE_MS > 0) {
      await delay(EXTRA_SETTLE_MS);
    }

    const finalCheck = await assertPublicHttpUrl(page.url(), dnsCache);
    if (!finalCheck.ok) {
      throw new Error("Redirected to a blocked URL");
    }

    const type = format === "png" ? "png" : "jpeg";
    const buffer = await page.screenshot({
      type,
      ...(type === "jpeg" ? { quality: 88 } : {}),
      fullPage: false,
      animations: "disabled",
      timeout: 5000,
    });

    return {
      buffer,
      contentType: type === "png" ? "image/png" : "image/jpeg",
    };
  } finally {
    await context.close().catch(() => {});
  }
}

const server = http.createServer(async (req, res) => {
  const reqUrl = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);

  if (req.method === "GET" && reqUrl.pathname === "/health") {
    sendJson(res, 200, {
      ok: true,
      busy: activeCount,
      queued: waiters.length,
      maxConcurrency: MAX_CONCURRENCY,
    });
    return;
  }

  if (req.method !== "GET" || reqUrl.pathname !== "/screenshot") {
    sendJson(res, 404, { error: "Not found" });
    return;
  }

  if (!isAuthorized(req)) {
    sendJson(res, 401, { error: "Unauthorized" });
    return;
  }

  const rawTarget = reqUrl.searchParams.get("url")?.trim() || "";
  if (!rawTarget) {
    sendJson(res, 400, { error: "Missing url query parameter" });
    return;
  }

  const requestedFormat = reqUrl.searchParams.get("format")?.toLowerCase() === "png" ? "png" : "jpeg";

  const initialCheck = await assertPublicHttpUrl(rawTarget);
  if (!initialCheck.ok) {
    sendJson(res, 400, { error: initialCheck.reason });
    return;
  }

  const acquired = await acquireSlot();
  if (!acquired) {
    sendJson(res, 429, { error: "Screenshot queue is full, retry shortly" });
    return;
  }

  try {
    const { buffer, contentType } = await capturePage(initialCheck.url, requestedFormat);
    res.writeHead(200, {
      "Content-Type": contentType,
      "Content-Length": buffer.byteLength,
      "Cache-Control": "no-store",
    });
    res.end(buffer);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Screenshot capture failed";
    console.error(`[capture failed] ${initialCheck.url}: ${message}`);
    sendJson(res, 502, { error: "Screenshot capture failed" });
  } finally {
    releaseSlot();
  }
});

server.listen(PORT, HOST, () => {
  console.log(`UIDeck screenshot service listening on http://${HOST}:${PORT} (concurrency=${MAX_CONCURRENCY})`);
});

async function shutdown(signal) {
  console.log(`Received ${signal}, shutting down...`);
  server.close();
  if (browserInstance) {
    await browserInstance.close().catch(() => {});
  }
  process.exit(0);
}

process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT"));
