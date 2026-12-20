"use client";

import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import * as React from "react";
import { Check, Copy, X } from "reicon-react";
import { useDeckStore } from "@/features/vault/deck-store";

async function copyTextToClipboard(text: string): Promise<void> {
  if (typeof navigator === "undefined" || !navigator.clipboard) return;
  await navigator.clipboard.writeText(text).catch(() => undefined);
}

function ConnectExtensionContent() {
  const {
    extensionTokens,
    activeExtensionToken,
    generateExtensionToken,
    revokeExtensionToken,
  } = useDeckStore();
  const [connectConfirmed, setConnectConfirmed] = React.useState(false);
  const [copied, setCopied] = React.useState(false);
  const connectTimerRef = React.useRef<number | null>(null);
  const copyTimerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    return () => {
      if (connectTimerRef.current !== null) {
        window.clearTimeout(connectTimerRef.current);
      }
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  function handleConnect() {
    const record = generateExtensionToken();
    void copyTextToClipboard(record.token);
    setConnectConfirmed(true);
    if (connectTimerRef.current !== null) {
      window.clearTimeout(connectTimerRef.current);
    }
    connectTimerRef.current = window.setTimeout(() => {
      setConnectConfirmed(false);
      connectTimerRef.current = null;
    }, 1800);
  }

  async function handleTokenAction() {
    if (!activeExtensionToken) {
      generateExtensionToken();
      return;
    }

    await copyTextToClipboard(activeExtensionToken.token);
    setCopied(true);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopied(false);
      copyTimerRef.current = null;
    }, 1800);
  }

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
        className="h-11 w-full rounded-input bg-accent text-accent-foreground text-[16px] font-medium inline-flex items-center justify-center gap-2 hover:opacity-90 cursor-pointer transition-opacity"
      >
        {connectConfirmed ? (
          <>
            <Check size={18} aria-hidden="true" />
            <span>Connected</span>
          </>
        ) : (
          <span>Connect Chrome Extension</span>
        )}
      </button>

      <div className="flex flex-col gap-2.5">
        <p className="text-[14px] text-ink-secondary">Personal Token</p>
        <div className="h-12 pl-4 pr-2 rounded-input bg-tint border border-hairline-strong flex items-center justify-between gap-3">
          <span className="min-w-0 truncate font-mono text-[14px] font-medium text-ink">
            {activeExtensionToken?.maskedToken ?? "No active token"}
          </span>
          <button
            type="button"
            onClick={handleTokenAction}
            className="h-8 px-3 shrink-0 rounded-control bg-canvas border border-hairline text-[13px] font-medium text-ink inline-flex items-center gap-1.5 hover:border-hairline-strong cursor-pointer transition-colors"
          >
            {copied ? (
              <Check size={14} aria-hidden="true" className="text-accent" />
            ) : (
              <Copy size={14} aria-hidden="true" />
            )}
            <span>
              {copied
                ? "Copied"
                : activeExtensionToken
                  ? "Copy"
                  : "Generate"}
            </span>
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-2 pt-1">
        {extensionTokens.map((token) => (
          <div
            key={token.id}
            className="flex items-center justify-between gap-4"
          >
            <div className="flex min-w-0 items-baseline gap-2">
              <span className="truncate text-[14px] font-medium text-ink">
                {token.deviceLabel}
              </span>
              <span className="shrink-0 text-[13px] text-ink-secondary">
                {token.lastUsedLabel}
              </span>
            </div>
            <button
              type="button"
              onClick={() => revokeExtensionToken(token.id)}
              className="shrink-0 text-[14px] font-medium text-destructive hover:opacity-80 cursor-pointer transition-opacity"
            >
              Revoke
            </button>
          </div>
        ))}
      </div>
    </>
  );
}

export function ConnectExtensionModal() {
  const { isConnectExtensionOpen, setConnectExtensionOpen } = useDeckStore();

  return (
    <Dialog
      open={isConnectExtensionOpen}
      onOpenChange={(open) => setConnectExtensionOpen(open)}
    >
      <DialogBackdrop className="fixed inset-0 bg-scrim transition-opacity duration-150 data-starting-style:opacity-0 data-ending-style:opacity-0 motion-reduce:transition-none" />
      <DialogContent className="fixed top-1/2 left-1/2 m-0 flex w-[calc(100vw-32px)] max-w-[480px] -translate-x-1/2 -translate-y-1/2 flex-col gap-6 rounded-dialog border border-hairline-strong bg-canvas p-7 text-ink shadow-none outline-none transition-[opacity,scale] duration-150 data-starting-style:scale-95 data-starting-style:opacity-0 data-ending-style:scale-95 data-ending-style:opacity-0 motion-reduce:transition-none">
        <ConnectExtensionContent />
      </DialogContent>
    </Dialog>
  );
}
