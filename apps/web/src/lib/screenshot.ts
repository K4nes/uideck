import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./supabase/database.types";
import {
  SCREENSHOTS_BUCKET,
  buildScreenshotObjectPath,
  type ScreenshotExtension,
} from "./supabase/mappers";

const MAX_SCREENSHOT_BYTES = 10 * 1024 * 1024;
const CAPTURE_TIMEOUT_MS = 20_000;
const SCREENSHOT_EXTENSIONS: readonly ScreenshotExtension[] = [
  "png",
  "jpg",
  "webp",
];

type ScreenshotContentType = "image/png" | "image/jpeg" | "image/webp";

export interface CapturedScreenshot {
  buffer: Uint8Array;
  contentType: ScreenshotContentType;
  ext: ScreenshotExtension;
}

function isHttpUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function resolveImageMeta(
  header: string | null,
): { contentType: ScreenshotContentType; ext: ScreenshotExtension } | null {
  const type = (header ?? "").split(";")[0]?.trim().toLowerCase();
  if (type === "image/png") return { contentType: "image/png", ext: "png" };
  if (type === "image/jpeg" || type === "image/jpg") {
    return { contentType: "image/jpeg", ext: "jpg" };
  }
  if (type === "image/webp") return { contentType: "image/webp", ext: "webp" };
  return null;
}

async function readImageResponse(res: Response): Promise<CapturedScreenshot | null> {
  if (!res.ok) return null;
  const meta = resolveImageMeta(res.headers.get("content-type"));
  if (!meta) return null;
  const buffer = new Uint8Array(await res.arrayBuffer());
  if (buffer.byteLength === 0 || buffer.byteLength > MAX_SCREENSHOT_BYTES) {
    return null;
  }
  return { buffer, contentType: meta.contentType, ext: meta.ext };
}

async function fetchImage(url: string): Promise<CapturedScreenshot | null> {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(CAPTURE_TIMEOUT_MS),
  });
  return readImageResponse(res);
}

function readNestedScreenshotUrl(payload: unknown): unknown {
  if (typeof payload !== "object" || payload === null) return undefined;
  const record = payload as {
    data?: { screenshot?: { url?: unknown } };
    screenshotUrl?: unknown;
    url?: unknown;
  };
  return (
    record.data?.screenshot?.url ?? record.screenshotUrl ?? record.url
  );
}

function isPrivateOrLocalHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (
    lower === "localhost" ||
    lower === "0.0.0.0" ||
    lower === "::1" ||
    lower.endsWith(".local") ||
    lower.endsWith(".internal")
  ) {
    return true;
  }
  if (/^127\./.test(lower)) return true;
  if (/^10\./.test(lower)) return true;
  if (/^192\.168\./.test(lower)) return true;
  if (/^169\.254\./.test(lower)) return true;
  const match172 = /^172\.(\d+)\./.exec(lower);
  if (match172) {
    const second = Number(match172[1]);
    if (second >= 16 && second <= 31) return true;
  }
  return false;
}

export function isPublicHttpUrl(value: unknown): value is string {
  if (!isHttpUrl(value)) return false;
  try {
    const parsed = new URL(value);
    if (!parsed.hostname.includes(".")) return false;
    return !isPrivateOrLocalHostname(parsed.hostname);
  } catch {
    return false;
  }
}

export async function captureWebsiteScreenshotPreviewUrl(
  targetUrl: string,
): Promise<string | null> {
  try {
    if (!isPublicHttpUrl(targetUrl)) return null;

    const apiUrl = process.env.SCREENSHOT_API_URL?.trim();
    if (apiUrl) {
      const apiKey = process.env.SCREENSHOT_API_KEY?.trim();
      let requestUrl: string;
      if (apiUrl.includes("{url}")) {
        requestUrl = apiUrl.replace("{url}", encodeURIComponent(targetUrl));
      } else {
        const parsed = new URL(apiUrl);
        parsed.searchParams.set("url", targetUrl);
        requestUrl = parsed.toString();
      }

      const headers: Record<string, string> = {};
      if (apiKey) headers.Authorization = `Bearer ${apiKey}`;

      const res = await fetch(requestUrl, {
        headers,
        signal: AbortSignal.timeout(CAPTURE_TIMEOUT_MS),
      });
      if (!res.ok) return null;

      const contentType = (res.headers.get("content-type") ?? "").toLowerCase();
      if (contentType.startsWith("image/")) {
        const captured = await readImageResponse(res);
        if (!captured) return null;
        return `data:${captured.contentType};base64,${Buffer.from(captured.buffer).toString("base64")}`;
      }
      if (contentType.includes("application/json")) {
        const json: unknown = await res.json();
        const candidate = readNestedScreenshotUrl(json);
        return isHttpUrl(candidate) ? candidate : null;
      }
      return null;
    }

    const microlinkUrl = `https://api.microlink.io/?url=${encodeURIComponent(targetUrl)}&screenshot=true&meta=false&viewport.width=1440&viewport.height=900&viewport.deviceScaleFactor=1`;
    const res = await fetch(microlinkUrl, {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(CAPTURE_TIMEOUT_MS),
    });
    if (!res.ok) return null;

    const payload: unknown = await res.json();
    if (typeof payload !== "object" || payload === null) return null;
    const candidate = (payload as { data?: { screenshot?: { url?: unknown } } })
      .data?.screenshot?.url;
    return isHttpUrl(candidate) ? candidate : null;
  } catch {
    return null;
  }
}

export async function captureWebsiteScreenshot(
  targetUrl: string,
): Promise<CapturedScreenshot | null> {
  try {
    if (!isHttpUrl(targetUrl)) return null;

    const apiUrl = process.env.SCREENSHOT_API_URL?.trim();
    if (apiUrl) {
      const apiKey = process.env.SCREENSHOT_API_KEY?.trim();
      let requestUrl: string;
      if (apiUrl.includes("{url}")) {
        requestUrl = apiUrl.replace("{url}", encodeURIComponent(targetUrl));
      } else {
        const parsed = new URL(apiUrl);
        parsed.searchParams.set("url", targetUrl);
        requestUrl = parsed.toString();
      }

      const headers: Record<string, string> = {};
      if (apiKey) headers.Authorization = `Bearer ${apiKey}`;

      const res = await fetch(requestUrl, {
        headers,
        signal: AbortSignal.timeout(CAPTURE_TIMEOUT_MS),
      });
      if (!res.ok) return null;

      const contentType = (res.headers.get("content-type") ?? "").toLowerCase();
      if (contentType.startsWith("image/")) {
        return readImageResponse(res);
      }
      if (contentType.includes("application/json")) {
        const json: unknown = await res.json();
        const candidate = readNestedScreenshotUrl(json);
        if (!isHttpUrl(candidate)) return null;
        return fetchImage(candidate);
      }
      return null;
    }

    const microlinkUrl = `https://api.microlink.io/?url=${encodeURIComponent(targetUrl)}&screenshot=true&meta=false&viewport.width=1440&viewport.height=900&viewport.deviceScaleFactor=1`;
    const res = await fetch(microlinkUrl, {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(CAPTURE_TIMEOUT_MS),
    });
    if (!res.ok) return null;

    const payload: unknown = await res.json();
    if (typeof payload !== "object" || payload === null) return null;
    const candidate = (payload as { data?: { screenshot?: { url?: unknown } } })
      .data?.screenshot?.url;
    if (!isHttpUrl(candidate)) return null;

    return fetchImage(candidate);
  } catch {
    return null;
  }
}

export async function uploadLibraryScreenshot(
  supabase: SupabaseClient<Database>,
  userId: string,
  libraryId: string,
  targetUrl: string,
): Promise<string | null> {
  const captured = await captureWebsiteScreenshot(targetUrl);
  if (!captured) return null;

  try {
    const objectPath = buildScreenshotObjectPath(
      userId,
      libraryId,
      captured.ext,
    );
    const { error } = await supabase.storage
      .from(SCREENSHOTS_BUCKET)
      .upload(objectPath, captured.buffer, {
        contentType: captured.contentType,
        upsert: true,
        cacheControl: "3600",
      });
    if (error) return null;

    const { data } = supabase.storage
      .from(SCREENSHOTS_BUCKET)
      .getPublicUrl(objectPath);
    return data.publicUrl ? `${data.publicUrl}?v=${Date.now()}` : null;
  } catch {
    return null;
  }
}

export async function deleteLibraryScreenshot(
  supabase: SupabaseClient<Database>,
  userId: string,
  libraryId: string,
): Promise<void> {
  try {
    const paths = SCREENSHOT_EXTENSIONS.map((ext) =>
      buildScreenshotObjectPath(userId, libraryId, ext),
    );
    await supabase.storage.from(SCREENSHOTS_BUCKET).remove(paths);
  } catch {
    // Best-effort storage cleanup; deletion of the library still proceeds.
  }
}
