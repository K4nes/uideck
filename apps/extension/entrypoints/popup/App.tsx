import {
  deriveShortLibraryTitle,
  extractDomainName,
  normalizeLibraryUrl,
  type Collection,
  type DomSignals,
} from "@uideck/shared";
import React from "react";
import {
  ArrowUpRight,
  ArrowsRotate,
  Check,
  ChevronDown,
  Globe,
  Logout,
} from "reicon-react";
import { BrandMark } from "./brand-mark";
import {
  ExtensionApiError,
  captureLibrary,
  fetchExtensionOptions,
  type ExtensionCategory,
} from "../../lib/api";
import { scrapePageDomSignals } from "../../lib/dom-scrape";
import {
  DEFAULT_API_BASE_URL,
  clearConnection,
  getConnection,
  saveConnection,
  type ExtensionConnection,
} from "../../lib/storage";
import { CategorySelect } from "./category-select";

type PopupScreen =
  | "loading"
  | "not-connected"
  | "connected"
  | "unsupported"
  | "capture"
  | "saved";

type UnsupportedReason = "uideck" | "page";

interface TabSnapshot {
  url: string;
  domain: string;
  title: string;
  screenshotDataUrl: string | null;
  domSignals?: DomSignals;
}

type CaptureTabResult =
  | { ok: true; snapshot: TabSnapshot }
  | { ok: false; reason: UnsupportedReason };

function isUidOrigin(parsed: URL, apiBaseUrl: string): boolean {
  try {
    const appUrl = new URL(apiBaseUrl);
    return parsed.origin === appUrl.origin;
  } catch {
    return false;
  }
}

function classifyUrl(
  rawUrl: string | undefined,
  apiBaseUrl: string,
): "capturable" | UnsupportedReason {
  if (!rawUrl) return "page";
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return "page";
    }
    if (parsed.hostname === "chromewebstore.google.com") return "page";
    if (isUidOrigin(parsed, apiBaseUrl)) return "uideck";
    return "capturable";
  } catch {
    return "page";
  }
}

async function captureActiveTab(apiBaseUrl: string): Promise<CaptureTabResult> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const kind = classifyUrl(tab?.url, apiBaseUrl);
  if (!tab?.id || !tab.url || kind !== "capturable") {
    return { ok: false, reason: kind === "uideck" ? "uideck" : "page" };
  }

  const normalizedUrl = normalizeLibraryUrl(tab.url);
  const domain = extractDomainName(normalizedUrl);

  let screenshotDataUrl: string | null = null;
  try {
    screenshotDataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, {
      format: "jpeg",
      quality: 82,
    });
  } catch {
    screenshotDataUrl = null;
  }

  let domSignals: DomSignals | undefined;
  try {
    const [result] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: scrapePageDomSignals,
    });
    if (result?.result) {
      domSignals = result.result;
    }
  } catch {
    domSignals = undefined;
  }

  const rawTitle = (tab.title || domSignals?.title || "").trim().slice(0, 160);
  const title = deriveShortLibraryTitle(rawTitle, domain);

  return {
    ok: true,
    snapshot: {
      url: normalizedUrl,
      domain,
      title,
      screenshotDataUrl,
      domSignals: domSignals
        ? { ...domSignals, title: domSignals.title || rawTitle }
        : undefined,
    },
  };
}

export default function App() {
  const [screen, setScreen] = React.useState<PopupScreen>("loading");
  const [unsupportedReason, setUnsupportedReason] =
    React.useState<UnsupportedReason>("page");
  const [connection, setConnection] = React.useState<ExtensionConnection | null>(
    null,
  );
  const [collections, setCollections] = React.useState<Collection[]>([]);
  const [categories, setCategories] = React.useState<ExtensionCategory[]>([]);
  const [tabData, setTabData] = React.useState<TabSnapshot | null>(null);

  const [tokenInput, setTokenInput] = React.useState("");
  const [isLinking, setIsLinking] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const [selectedCategories, setSelectedCategories] = React.useState<string[]>(
    [],
  );
  const [selectedCollectionId, setSelectedCollectionId] = React.useState("");
  const [note, setNote] = React.useState("");
  const [isSaving, setIsSaving] = React.useState(false);
  const [isRetaking, setIsRetaking] = React.useState(false);
  const [savedCollectionLabel, setSavedCollectionLabel] = React.useState("Vault");
  const [savedCollectionSlug, setSavedCollectionSlug] = React.useState<
    string | null
  >(null);

  const loadCaptureState = React.useCallback(async (conn: ExtensionConnection) => {
    setErrorMessage(null);
    const result = await captureActiveTab(conn.apiBaseUrl);
    if (!result.ok) {
      setConnection(conn);
      setUnsupportedReason(result.reason);
      setScreen("unsupported");
      return;
    }
    setTabData(result.snapshot);
    setConnection(conn);

    try {
      const options = await fetchExtensionOptions(conn);
      setCollections(options.collections);
      setCategories(options.categories);
      setScreen("capture");
    } catch (err) {
      if (err instanceof ExtensionApiError && err.status === 401) {
        await clearConnection();
        setConnection(null);
        setErrorMessage(err.message);
        setScreen("not-connected");
        return;
      }
      setErrorMessage(
        err instanceof Error ? err.message : "Unable to reach UIDeck.",
      );
      setScreen("capture");
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    (async () => {
      const conn = await getConnection();
      if (!active) return;
      if (!conn) {
        setScreen("not-connected");
        return;
      }
      await loadCaptureState(conn);
    })();
    return () => {
      active = false;
    };
  }, [loadCaptureState]);

  async function handleLinkToken(event: React.FormEvent) {
    event.preventDefault();
    const token = tokenInput.trim();
    if (!token || isLinking) return;

    setIsLinking(true);
    setErrorMessage(null);
    try {
      const candidate: ExtensionConnection = {
        token,
        apiBaseUrl: DEFAULT_API_BASE_URL,
      };
      const options = await fetchExtensionOptions(candidate);
      await saveConnection(candidate);
      setConnection(candidate);
      setCollections(options.collections);
      setCategories(options.categories);
      setTokenInput("");
      setScreen("connected");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Invalid or revoked token.",
      );
    } finally {
      setIsLinking(false);
    }
  }

  async function handleDisconnect() {
    await clearConnection();
    setConnection(null);
    setCollections([]);
    setCategories([]);
    setSelectedCategories([]);
    setSelectedCollectionId("");
    setNote("");
    setErrorMessage(null);
    setScreen("not-connected");
  }

  async function handleSave(event?: React.FormEvent) {
    event?.preventDefault();
    if (!connection || !tabData || isSaving) return;

    setIsSaving(true);
    setErrorMessage(null);
    try {
      const collectionIds = selectedCollectionId ? [selectedCollectionId] : [];
      await captureLibrary(connection, {
        url: tabData.url,
        title: tabData.title,
        screenshotDataUrl: tabData.screenshotDataUrl ?? undefined,
        domSignals: tabData.domSignals,
        categories: selectedCategories,
        collectionIds,
        personalNote: note.trim() ? note.trim() : undefined,
        source: "extension",
      });

      const chosen = collections.find((c) => c.id === selectedCollectionId);
      setSavedCollectionLabel(chosen ? chosen.name : "Vault");
      setSavedCollectionSlug(chosen ? chosen.slug : null);
      setScreen("saved");
    } catch (err) {
      if (err instanceof ExtensionApiError && err.status === 401) {
        await clearConnection();
        setConnection(null);
        setErrorMessage(err.message);
        setScreen("not-connected");
        return;
      }
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to save library.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleRetakeScreenshot() {
    if (isRetaking || !tabData) return;
    setIsRetaking(true);
    try {
      const [tab] = await chrome.tabs.query({
        active: true,
        currentWindow: true,
      });
      if (!tab?.windowId) return;
      const screenshotDataUrl = await chrome.tabs.captureVisibleTab(
        tab.windowId,
        { format: "jpeg", quality: 82 },
      );
      setTabData((prev) => (prev ? { ...prev, screenshotDataUrl } : prev));
    } catch {
      // Keep the existing preview if capture fails.
    } finally {
      setIsRetaking(false);
    }
  }

  function openInNewTab(path: string) {
    const base = connection?.apiBaseUrl ?? DEFAULT_API_BASE_URL;
    void chrome.tabs.create({ url: `${base}${path}` });
  }

  if (screen === "loading") {
    return (
      <div className="flex min-h-[220px] flex-col gap-4 bg-canvas p-5">
        <span className="inline-flex items-center gap-2 text-[18px] font-bold tracking-[-0.025em] text-ink">
          <BrandMark />
          UIDeck
        </span>
        <div className="aspect-[16/10] w-full animate-pulse rounded-[12px] border border-hairline bg-tint" />
      </div>
    );
  }

  if (screen === "not-connected") {
    return (
      <div className="flex flex-col gap-5 bg-canvas p-5">
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 text-[18px] font-bold tracking-[-0.025em] text-ink">
            <BrandMark />
            UIDeck
          </span>
          <span className="text-[13px] text-ink-secondary">Not connected</span>
        </div>

        <button
          type="button"
          onClick={() => openInNewTab("/vault")}
          className="h-11 w-full cursor-pointer rounded-[12px] bg-accent-solid text-[14px] font-semibold text-accent-foreground transition-opacity hover:opacity-90"
        >
          Connect to UIDeck
        </button>

        <form onSubmit={handleLinkToken} className="flex flex-col gap-2">
          <label
            htmlFor="uideck-token"
            className="text-[13px] font-medium text-ink-secondary"
          >
            Or paste token
          </label>
          <div className="flex items-center gap-2">
            <input
              id="uideck-token"
              type="password"
              value={tokenInput}
              onChange={(event) => {
                setTokenInput(event.target.value);
                if (errorMessage) setErrorMessage(null);
              }}
              placeholder="uideck_..."
              autoComplete="off"
              className="h-10 min-w-0 flex-1 rounded-[10px] border border-hairline-strong bg-tint px-3 font-mono text-[13px] text-ink placeholder:text-ink-secondary focus:border-accent focus:outline-none"
            />
            <button
              type="submit"
              disabled={!tokenInput.trim() || isLinking}
              className="h-10 shrink-0 cursor-pointer rounded-[10px] border border-hairline-strong bg-surface px-4 text-[14px] font-medium text-ink transition-colors hover:bg-tint disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isLinking ? "…" : "Link"}
            </button>
          </div>
          {errorMessage ? (
            <p role="alert" className="text-[12px] text-destructive">
              {errorMessage}
            </p>
          ) : null}
        </form>
      </div>
    );
  }

  if (screen === "connected") {
    return (
      <div className="flex flex-col gap-4 bg-canvas p-4">
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 text-[16px] font-bold tracking-[-0.025em] text-ink">
            <BrandMark className="size-4" />
            UIDeck
          </span>
          <button
            type="button"
            onClick={handleDisconnect}
            aria-label="Disconnect extension"
            className="inline-flex size-7 cursor-pointer items-center justify-center rounded-[8px] text-ink-secondary transition-colors hover:bg-tint hover:text-ink"
          >
            <Logout size={15} aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent-solid text-accent-foreground">
            <Check size={17} aria-hidden="true" />
          </div>
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="text-[15px] font-bold tracking-[-0.02em] text-ink">
              Connected
            </span>
            <span className="text-[12.5px] leading-[1.45] text-ink-secondary">
              Open any UI library site and click the UIDeck icon to save it.
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => window.close()}
          className="h-[38px] w-full cursor-pointer rounded-[9px] bg-accent-solid text-[13.5px] font-semibold text-accent-foreground transition-opacity hover:opacity-90"
        >
          Done
        </button>
      </div>
    );
  }

  if (screen === "unsupported") {
    return (
      <div className="flex flex-col gap-3.5 bg-canvas p-4">
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 text-[16px] font-bold tracking-[-0.025em] text-ink">
            <BrandMark className="size-4" />
            UIDeck
          </span>
          <button
            type="button"
            onClick={handleDisconnect}
            aria-label="Disconnect extension"
            className="inline-flex size-7 cursor-pointer items-center justify-center rounded-[8px] text-ink-secondary transition-colors hover:bg-tint hover:text-ink"
          >
            <Logout size={15} aria-hidden="true" />
          </button>
        </div>
        <p className="text-[13px] leading-[1.45] text-ink-secondary">
          {unsupportedReason === "uideck"
            ? "You’re on UIDeck — open a library website to save a screenshot into your vault."
            : "Open a library website to save a screenshot into UIDeck."}
        </p>
        <button
          type="button"
          onClick={() => openInNewTab("/vault")}
          className="inline-flex h-[36px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-[9px] border border-hairline-strong bg-tint text-[13px] font-medium text-ink transition-colors hover:bg-surface"
        >
          <span>Open Vault</span>
          <ArrowUpRight size={14} className="text-accent" aria-hidden="true" />
        </button>
      </div>
    );
  }

  if (screen === "saved" && tabData) {
    return (
      <div className="flex flex-col gap-5 bg-canvas p-5">
        <div className="flex items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent-solid text-accent-foreground">
            <Check size={18} aria-hidden="true" />
          </div>
          <div className="flex min-w-0 flex-col">
            <span className="text-[16px] font-bold tracking-[-0.02em] text-ink">
              Saved
            </span>
            <span className="truncate text-[13px] text-ink-secondary">
              {savedCollectionLabel}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-[12px] border border-hairline bg-surface p-2.5">
          {tabData.screenshotDataUrl ? (
            <img
              src={tabData.screenshotDataUrl}
              alt={tabData.title}
              className="h-12 w-18 shrink-0 rounded-[8px] border border-hairline object-cover object-top"
            />
          ) : (
            <div className="flex h-12 w-18 shrink-0 items-center justify-center rounded-[8px] border border-hairline bg-tint text-ink-secondary">
              <Globe size={16} aria-hidden="true" />
            </div>
          )}
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="truncate text-[14px] font-semibold text-ink">
              {tabData.title}
            </span>
            <span className="truncate text-[13px] text-ink-secondary">
              {tabData.domain}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            openInNewTab(
              savedCollectionSlug
                ? `/vault/collections/${savedCollectionSlug}`
                : "/vault",
            )
          }
          className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-[10px] border border-hairline-strong bg-tint text-[14px] font-medium text-ink transition-colors hover:bg-surface"
        >
          <span>Open in UIDeck</span>
          <ArrowUpRight size={15} className="text-accent" aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="flex flex-col gap-2.5 bg-canvas p-4">
      <div className="flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 text-[16px] font-bold tracking-[-0.025em] text-ink">
          <BrandMark className="size-4" />
          UIDeck
        </span>
        <button
          type="button"
          onClick={handleDisconnect}
          aria-label="Disconnect extension"
          className="inline-flex size-7 cursor-pointer items-center justify-center rounded-[8px] text-ink-secondary transition-colors hover:bg-tint hover:text-ink"
        >
          <Logout size={15} aria-hidden="true" />
        </button>
      </div>

      <div className="relative aspect-[16/9] w-full overflow-hidden rounded-[10px] border border-hairline bg-surface">
        {tabData?.screenshotDataUrl ? (
          <img
            src={tabData.screenshotDataUrl}
            alt={tabData.title}
            className={`h-full w-full object-cover object-top transition-opacity ${
              isRetaking ? "opacity-60" : "opacity-100"
            }`}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center gap-2 text-ink-secondary">
            <Globe size={18} aria-hidden="true" />
            <span className="text-[12.5px]">{tabData?.domain}</span>
          </div>
        )}
        <button
          type="button"
          onClick={() => void handleRetakeScreenshot()}
          disabled={isRetaking}
          aria-label="Retake screenshot"
          title="Retake screenshot"
          className="absolute right-2 bottom-2 inline-flex size-7 cursor-pointer items-center justify-center rounded-[7px] border border-hairline-strong bg-canvas/80 text-ink backdrop-blur-sm transition-opacity hover:bg-canvas disabled:cursor-default disabled:opacity-50"
        >
          <ArrowsRotate
            size={13}
            aria-hidden="true"
            className={isRetaking ? "animate-spin" : ""}
          />
        </button>
      </div>

      <div className="flex items-baseline justify-between gap-2.5">
        <span className="truncate text-[14.5px] font-semibold tracking-[-0.015em] text-ink">
          {tabData?.title}
        </span>
        <span className="shrink-0 text-[12px] text-ink-secondary">
          {tabData?.domain}
        </span>
      </div>

      {categories.length > 0 ? (
        <CategorySelect
          id="uideck-categories"
          categories={categories}
          selected={selectedCategories}
          onChange={setSelectedCategories}
        />
      ) : null}

      <div className="flex flex-col gap-1">
        <label
          htmlFor="uideck-collection"
          className="text-[12px] font-medium text-ink-secondary"
        >
          Collection
        </label>
        <div className="relative">
          <select
            id="uideck-collection"
            value={selectedCollectionId}
            onChange={(event) => setSelectedCollectionId(event.target.value)}
            className="h-[38px] w-full cursor-pointer appearance-none rounded-[10px] border border-hairline bg-tint pl-3 pr-8 text-[13px] font-medium text-ink focus:border-accent focus:outline-none"
          >
            <option value="">None</option>
            {collections.map((collection) => (
              <option key={collection.id} value={collection.id}>
                {collection.name}
              </option>
            ))}
          </select>
          <ChevronDown
            size={14}
            aria-hidden="true"
            className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-secondary"
          />
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <label
          htmlFor="uideck-note"
          className="text-[12px] font-medium text-ink-secondary"
        >
          Note
        </label>
        <textarea
          id="uideck-note"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          onKeyDown={(event) => {
            if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
              event.preventDefault();
              void handleSave();
            }
          }}
          placeholder="Add a personal note…"
          className="min-h-[54px] w-full resize-none rounded-[10px] border border-hairline-strong bg-tint px-3 py-2 text-[13px] leading-[1.4] text-ink placeholder:text-ink-secondary focus:border-accent focus:outline-none"
        />
      </div>

      {errorMessage ? (
        <p role="alert" className="text-[12px] text-destructive">
          {errorMessage}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={isSaving}
        className="h-[38px] w-full cursor-pointer rounded-[9px] bg-accent-solid text-[13.5px] font-semibold text-accent-foreground transition-opacity hover:opacity-90 disabled:cursor-default disabled:opacity-60"
      >
        {isSaving ? "Saving…" : "Save"}
      </button>
    </form>
  );
}
