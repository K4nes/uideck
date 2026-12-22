"use client";

import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import * as React from "react";
import { AlertCircle, Check, Copy, InfoCircle, Send, X } from "reicon-react";
import { useDeckStore } from "@/features/vault/deck-store";

const CONFIGURED_EXTENSION_ID = process.env.NEXT_PUBLIC_EXTENSION_ID?.trim() ?? "";
const HANDOFF_TIMEOUT_MS = 2500;
const FEEDBACK_RESET_MS = 2000;
const EXTENSION_NOT_DETECTED_MESSAGE =
  "Chrome extension not detected. Generate a token below and paste it manually.";
const HANDOFF_FAILED_MESSAGE =
  "Couldn't send token to the extension. Copy it below and paste it manually.";

interface ChromeRuntimeLike {
  sendMessage?: (
    extensionId: string,
    message: unknown,
    callback?: (response: unknown) => void,
  ) => void;
  lastError?: { message?: string };
}

type ChromeWindow = Window & { chrome?: { runtime?: ChromeRuntimeLike } };

function getChromeRuntime(): ChromeRuntimeLike | undefined {
  if (typeof window === "undefined") return undefined;
  return (window as ChromeWindow).chrome?.runtime;
}

const noopSubscribe = () => () => {};

function canSendToChromeExtension(): boolean {
  return Boolean(
    CONFIGURED_EXTENSION_ID &&
      typeof getChromeRuntime()?.sendMessage === "function",
  );
}

function handoffTokenToExtension(plainTextToken: string): Promise<boolean> {
  return new Promise((resolve) => {
    const runtime = getChromeRuntime();
    if (
      !CONFIGURED_EXTENSION_ID ||
      typeof runtime?.sendMessage !== "function" ||
      typeof window === "undefined"
    ) {
      resolve(false);
      return;
    }

    let settled = false;
    const timerId = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      resolve(false);
    }, HANDOFF_TIMEOUT_MS);

    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timerId);
      resolve(ok);
    };

    try {
      runtime.sendMessage(
        CONFIGURED_EXTENSION_ID,
        {
          type: "UIDECK_CONNECT_TOKEN",
          token: plainTextToken,
          apiBaseUrl: window.location.origin,
        },
        (response: unknown) => {
          if (getChromeRuntime()?.lastError) {
            finish(false);
            return;
          }
          if (response === undefined || response === null || response === false) {
            finish(false);
            return;
          }
          const okFlag =
            typeof response === "object" && response !== null && "ok" in response
              ? (response as { ok?: unknown }).ok
              : undefined;
          finish(okFlag !== false);
        },
      );
    } catch {
      finish(false);
    }
  });
}

function pingChromeExtension(): Promise<boolean> {
  return new Promise((resolve) => {
    const runtime = getChromeRuntime();
    if (
      !CONFIGURED_EXTENSION_ID ||
      typeof runtime?.sendMessage !== "function" ||
      typeof window === "undefined"
    ) {
      resolve(false);
      return;
    }

    let settled = false;
    const timerId = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      resolve(false);
    }, HANDOFF_TIMEOUT_MS);

    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timerId);
      resolve(ok);
    };

    try {
      runtime.sendMessage(
        CONFIGURED_EXTENSION_ID,
        { type: "UIDECK_PING" },
        (response: unknown) => {
          if (getChromeRuntime()?.lastError) {
            finish(false);
            return;
          }
          const okFlag =
            typeof response === "object" && response !== null && "ok" in response
              ? (response as { ok?: unknown }).ok
              : undefined;
          finish(okFlag === true);
        },
      );
    } catch {
      finish(false);
    }
  });
}

function formatRelativeTime(iso: string | null): string {
  if (!iso) return "Never used";
  const timestamp = new Date(iso).getTime();
  if (Number.isNaN(timestamp)) return "Never used";
  const elapsedMs = Date.now() - timestamp;
  if (elapsedMs < 60_000) return "Just now";
  const minutes = Math.floor(elapsedMs / 60_000);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

async function copyTextToClipboard(text: string): Promise<void> {
  if (typeof navigator === "undefined" || !navigator.clipboard) return;
  await navigator.clipboard.writeText(text).catch(() => undefined);
}

function ConnectExtensionContent() {
  const {
    extensionTokens,
    extensionTokensLoading,
    extensionTokensError,
    latestPlainTextToken,
    mintExtensionToken,
    revokeExtensionToken,
  } = useDeckStore();

  const [isMinting, setIsMinting] = React.useState(false);
  const [isConnecting, setIsConnecting] = React.useState(false);
  const [connectConfirmed, setConnectConfirmed] = React.useState(false);
  const [connectError, setConnectError] = React.useState<string | null>(null);
  const [copied, setCopied] = React.useState(false);
  const [sending, setSending] = React.useState(false);
  const [busyTokenId, setBusyTokenId] = React.useState<string | null>(null);
  const chromeAvailable = React.useSyncExternalStore(
    noopSubscribe,
    canSendToChromeExtension,
    () => false,
  );

  const mountedRef = React.useRef(true);
  const connectTimerRef = React.useRef<number | null>(null);
  const copyTimerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (connectTimerRef.current !== null) {
        window.clearTimeout(connectTimerRef.current);
      }
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const activeTokens = React.useMemo(
    () => extensionTokens.filter((token) => token.revokedAt === null),
    [extensionTokens],
  );

  function flashConnected() {
    setConnectConfirmed(true);
    if (connectTimerRef.current !== null) {
      window.clearTimeout(connectTimerRef.current);
    }
    connectTimerRef.current = window.setTimeout(() => {
      connectTimerRef.current = null;
      if (mountedRef.current) setConnectConfirmed(false);
    }, FEEDBACK_RESET_MS);
  }

  function flashCopied() {
    setCopied(true);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      copyTimerRef.current = null;
      if (mountedRef.current) setCopied(false);
    }, FEEDBACK_RESET_MS);
  }

  async function handleConnect() {
    if (isMinting || isConnecting) return;
    setConnectError(null);
    if (!canSendToChromeExtension()) {
      setConnectError(EXTENSION_NOT_DETECTED_MESSAGE);
      return;
    }
    setIsConnecting(true);
    try {
      const reachable = await pingChromeExtension();
      if (!mountedRef.current) return;
      if (!reachable) {
        setConnectError(EXTENSION_NOT_DETECTED_MESSAGE);
        return;
      }

      setIsMinting(true);
      const minted = await mintExtensionToken();
      if (!mountedRef.current) return;

      const delivered = await handoffTokenToExtension(minted.plainTextToken);
      if (!mountedRef.current) return;
      if (delivered) {
        flashConnected();
      } else {
        setConnectError(HANDOFF_FAILED_MESSAGE);
      }
    } catch {
      // Store already records extensionTokensError for display.
    } finally {
      if (mountedRef.current) {
        setIsMinting(false);
        setIsConnecting(false);
      }
    }
  }

  async function handleGenerateToken() {
    if (isMinting) return;
    setConnectError(null);
    setIsMinting(true);
    try {
      await mintExtensionToken();
    } catch {
      // Store already records extensionTokensError for display.
    } finally {
      if (mountedRef.current) setIsMinting(false);
    }
  }

  async function handleCopy() {
    if (!latestPlainTextToken) return;
    await copyTextToClipboard(latestPlainTextToken.plainTextToken);
    if (mountedRef.current) flashCopied();
  }

  async function handleSend() {
    if (!latestPlainTextToken || sending) return;
    setConnectError(null);
    setSending(true);
    const delivered = await handoffTokenToExtension(
      latestPlainTextToken.plainTextToken,
    );
    if (!mountedRef.current) return;
    setSending(false);
    if (delivered) {
      flashConnected();
    } else {
      setConnectError(HANDOFF_FAILED_MESSAGE);
    }
  }

  async function handleRevoke(tokenId: string) {
    if (busyTokenId !== null) return;
    setBusyTokenId(tokenId);
    try {
      await revokeExtensionToken(tokenId);
    } catch {
      // Store already records extensionTokensError for display.
    } finally {
      if (mountedRef.current) setBusyTokenId(null);
    }
  }

  const errorText = extensionTokensError;
  const isBusy = isMinting || isConnecting;

  return (
    <>
      <div className="flex items-center justify-between">
        <DialogTitle className="text-[18px] font-bold tracking-[-0.02em] text-ink">
          Connect Extension
        </DialogTitle>
        <DialogClose
          aria-label="Close"
          className="size-8 p-0 rounded-control bg-transparent border-0 text-ink-secondary hover:bg-tint hover:text-ink cursor-pointer"
        >
          <X size={18} aria-hidden="true" />
        </DialogClose>
      </div>

      <button
        type="button"
        onClick={handleConnect}
        disabled={isBusy}
        className="h-11 w-full rounded-input bg-accent-solid text-accent-foreground text-[16px] font-medium inline-flex items-center justify-center gap-2 hover:opacity-90 cursor-pointer transition-opacity disabled:opacity-60 disabled:cursor-default"
      >
        {connectConfirmed ? (
          <>
            <Check size={18} aria-hidden="true" />
            <span>Connected</span>
          </>
        ) : isBusy ? (
          <span>Connecting…</span>
        ) : (
          <span>Connect Chrome Extension</span>
        )}
      </button>

      {connectError ? (
        <p
          role="alert"
          className="flex items-start gap-1.5 text-[12.5px] leading-[1.4] text-destructive"
        >
          <AlertCircle
            size={14}
            aria-hidden="true"
            className="mt-0.5 shrink-0"
          />
          <span>{connectError}</span>
        </p>
      ) : null}

      <div className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <p className="text-[14px] text-ink-secondary">Personal Token</p>
          {latestPlainTextToken ? (
            <button
              type="button"
              onClick={handleGenerateToken}
              disabled={isBusy}
              className="text-[13px] font-medium text-accent hover:opacity-80 cursor-pointer transition-opacity disabled:opacity-50 disabled:cursor-default"
            >
              + New
            </button>
          ) : null}
        </div>
        <div className="min-h-12 pl-4 pr-2 py-2 rounded-input bg-tint border border-hairline-strong flex items-center justify-between gap-3">
          {latestPlainTextToken ? (
            <>
              <span className="min-w-0 flex-1 truncate font-mono text-[13px] text-ink select-all">
                {latestPlainTextToken.plainTextToken}
              </span>
              <div className="flex shrink-0 items-center gap-1">
                {chromeAvailable ? (
                  <button
                    type="button"
                    onClick={handleSend}
                    disabled={sending}
                    className="h-8 px-2 rounded-control bg-transparent border-0 text-[13px] font-medium text-ink-secondary hover:text-ink inline-flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-default"
                  >
                    <Send size={14} aria-hidden="true" />
                    <span>Send</span>
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={handleCopy}
                  className="h-8 px-3 shrink-0 rounded-control bg-canvas border border-hairline text-[13px] font-medium text-ink inline-flex items-center gap-1.5 hover:border-hairline-strong cursor-pointer transition-colors"
                >
                  {copied ? (
                    <Check size={14} aria-hidden="true" className="text-accent" />
                  ) : (
                    <Copy size={14} aria-hidden="true" />
                  )}
                  <span>{copied ? "Copied" : "Copy"}</span>
                </button>
              </div>
            </>
          ) : (
            <>
              <span className="min-w-0 flex-1 truncate font-mono text-[13px] text-ink-secondary">
                Shown once on creation
              </span>
              <button
                type="button"
                onClick={handleGenerateToken}
                disabled={isBusy}
                className="h-8 px-3 shrink-0 rounded-control bg-canvas border border-hairline text-[13px] font-medium text-ink inline-flex items-center gap-1.5 hover:border-hairline-strong cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-default"
              >
                <span>Generate</span>
              </button>
            </>
          )}
        </div>
        {latestPlainTextToken ? (
          <p className="flex items-start gap-1.5 text-[12.5px] leading-[1.4] text-ink">
            <InfoCircle
              size={14}
              aria-hidden="true"
              className="mt-0.5 shrink-0 text-accent"
            />
            <span>Save this token now — shown only once.</span>
          </p>
        ) : null}
      </div>

      {errorText ? (
        <p role="alert" className="text-[13px] text-destructive">
          {errorText}
        </p>
      ) : null}

      <div className="flex max-h-[200px] flex-col gap-2 overflow-y-auto pt-1">
        {extensionTokensLoading && extensionTokens.length === 0 ? (
          <>
            <div className="h-5 rounded-control bg-tint" />
            <div className="h-5 rounded-control bg-tint" />
          </>
        ) : null}

        {activeTokens.map((token) => {
          const rowBusy = busyTokenId === token.id;
          return (
            <div
              key={token.id}
              className="flex items-center justify-between gap-4"
            >
              <div className="flex min-w-0 items-baseline gap-2">
                <span className="truncate text-[14px] font-medium text-ink">
                  {token.label}
                </span>
                <span className="shrink-0 text-[13px] text-ink-secondary tabular-nums">
                  {formatRelativeTime(token.lastUsedAt)}
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleRevoke(token.id)}
                  disabled={rowBusy}
                  className="text-[13px] font-medium text-destructive hover:opacity-80 cursor-pointer transition-opacity disabled:opacity-50 disabled:cursor-default"
                >
                  Revoke
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

export function ConnectExtensionModal() {
  const { isConnectExtensionOpen, setConnectExtensionOpen } = useDeckStore();
  const [sessionKey, setSessionKey] = React.useState(0);

  return (
    <Dialog
      open={isConnectExtensionOpen}
      onOpenChange={(open) => {
        setConnectExtensionOpen(open);
        if (!open) setSessionKey((key) => key + 1);
      }}
    >
      <DialogBackdrop className="fixed inset-0 bg-scrim transition-opacity duration-150 data-starting-style:opacity-0 data-ending-style:opacity-0 motion-reduce:transition-none" />
      <DialogContent className="fixed top-1/2 left-1/2 m-0 flex w-[calc(100vw-32px)] max-w-[480px] -translate-x-1/2 -translate-y-1/2 flex-col gap-6 rounded-dialog border border-hairline-strong bg-canvas max-h-[calc(100dvh-32px)] overflow-y-auto p-5 text-ink shadow-none outline-none sm:p-7 transition-[opacity,scale] duration-150 data-starting-style:scale-95 data-starting-style:opacity-0 data-ending-style:scale-95 data-ending-style:opacity-0 motion-reduce:transition-none">
        <ConnectExtensionContent key={sessionKey} />
      </DialogContent>
    </Dialog>
  );
}
