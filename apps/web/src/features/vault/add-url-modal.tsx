"use client";

import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import { Field, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import { Textarea } from "@ui-sdk/react/textarea";
import {
  PRICING_TIERS,
  PRICING_TIER_LABELS,
  extractDomainName,
  normalizeLibraryUrl,
  type PricingTier,
} from "@uideck/shared";
import * as React from "react";
import { Check, ChevronDown, Globe, X } from "reicon-react";
import { CategoryTokenInput } from "./category-token-input";
import { useDeckStore } from "./deck-store";
import { collectCategorySuggestions } from "./vault-filters";

const NONE_VALUE = "__none__";

function resolveUrlInput(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const candidate = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  try {
    return normalizeLibraryUrl(candidate);
  } catch {
    return null;
  }
}

function isPreviewableDomain(domain: string | null): boolean {
  if (!domain) return false;
  return /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*\.[a-z]{2,}$/i.test(
    domain,
  );
}

type PreviewState =
  | { status: "idle" }
  | { status: "loading"; url: string }
  | { status: "ready"; url: string; previewUrl: string }
  | { status: "error"; url: string };

function AddUrlForm() {
  const {
    libraries,
    collections,
    customCategories,
    addUrlDefaultCollectionId,
    addLibrary,
    closeAddUrlModal,
  } = useDeckStore();
  const [url, setUrl] = React.useState("");
  const [pricing, setPricing] = React.useState<PricingTier>("free");
  const [categories, setCategories] = React.useState<string[]>([]);
  const [collectionId, setCollectionId] = React.useState(
    addUrlDefaultCollectionId ?? NONE_VALUE,
  );
  const [personalNote, setPersonalNote] = React.useState("");
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [previewState, setPreviewState] = React.useState<PreviewState>({
    status: "idle",
  });

  const isCollectionContext = addUrlDefaultCollectionId !== null;
  const resolvedUrl = resolveUrlInput(url);
  const previewDomain = resolvedUrl ? extractDomainName(resolvedUrl) : null;
  const canPreview = resolvedUrl !== null && isPreviewableDomain(previewDomain);
  const categorySuggestions = React.useMemo(
    () => collectCategorySuggestions(libraries, customCategories),
    [libraries, customCategories],
  );

  React.useEffect(() => {
    if (!canPreview || !resolvedUrl) {
      return;
    }

    const controller = new AbortController();
    const targetUrl = resolvedUrl;
    const timer = window.setTimeout(() => {
      setPreviewState({ status: "loading", url: targetUrl });
      void fetch("/api/libraries/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: targetUrl }),
        signal: controller.signal,
      })
        .then(async (response) => {
          if (!response.ok) {
            throw new Error("Preview unavailable");
          }
          const data = (await response.json()) as {
            previewUrl?: string | null;
          };
          if (controller.signal.aborted) return;
          if (data.previewUrl) {
            setPreviewState({
              status: "ready",
              url: targetUrl,
              previewUrl: data.previewUrl,
            });
          } else {
            setPreviewState({ status: "error", url: targetUrl });
          }
        })
        .catch(() => {
          if (controller.signal.aborted) return;
          setPreviewState({ status: "error", url: targetUrl });
        });
    }, 700);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [canPreview, resolvedUrl]);

  const activePreviewUrl =
    canPreview &&
    previewState.status === "ready" &&
    previewState.url === resolvedUrl
      ? previewState.previewUrl
      : null;
  const isFetchingPreview =
    canPreview &&
    previewState.status === "loading" &&
    previewState.url === resolvedUrl;

  const collectionItems = [
    { value: NONE_VALUE, label: "None" },
    ...collections.map((collection) => ({
      value: collection.id,
      label: collection.name,
    })),
  ];

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;
    const targetUrl = resolveUrlInput(url);
    if (!targetUrl) {
      setErrorMessage("Enter a valid URL");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      await addLibrary({
        url: targetUrl,
        pricing,
        collectionId: collectionId === NONE_VALUE ? null : collectionId,
        categories,
        personalNote,
      });
      closeAddUrlModal();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to add library",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <DialogTitle className="text-[18px] font-bold tracking-[-0.02em] text-ink">
          Add URL
        </DialogTitle>
        <DialogClose
          aria-label="Close"
          className="size-8 p-0 rounded-control bg-transparent border-0 text-ink-secondary hover:bg-tint hover:text-ink cursor-pointer"
        >
          <X size={18} aria-hidden="true" />
        </DialogClose>
      </div>

      <div className="flex flex-col gap-2">
        <Input
          aria-label="URL"
          value={url}
          onValueChange={(value) => {
            setUrl(value);
            if (errorMessage) setErrorMessage(null);
          }}
          placeholder="https://reactbits.dev"
          autoComplete="url"
          aria-invalid={errorMessage ? true : undefined}
          className="h-11 px-4 rounded-input bg-tint border border-hairline text-[14px] text-ink placeholder:text-ink-secondary"
        />
        {errorMessage ? (
          <p role="alert" className="text-[13px] text-destructive">
            {errorMessage}
          </p>
        ) : null}
      </div>

      <div
        className={`relative w-full h-[176px] rounded-card overflow-hidden border border-hairline ${
          previewDomain ? "bg-surface" : "bg-tint"
        }`}
      >
        {activePreviewUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={activePreviewUrl}
            alt={`${previewDomain ?? "Website"} preview`}
            className="w-full h-full object-cover object-top"
            onError={() => {
              if (resolvedUrl) {
                setPreviewState({ status: "error", url: resolvedUrl });
              }
            }}
          />
        ) : previewDomain ? (
          <div className="w-full h-full flex flex-col items-center justify-center gap-2 px-4">
            <Globe
              size={28}
              aria-hidden="true"
              className={`text-ink-secondary opacity-60 ${
                isFetchingPreview || isSubmitting
                  ? "animate-pulse motion-reduce:animate-none"
                  : ""
              }`}
            />
            <span className="max-w-full truncate text-[14px] font-medium text-ink-secondary">
              {previewDomain}
            </span>
            {isSubmitting ? (
              <span className="text-[13px] text-ink-secondary opacity-80">
                Capturing preview…
              </span>
            ) : isFetchingPreview ? (
              <span className="text-[13px] text-ink-secondary opacity-80">
                Fetching preview…
              </span>
            ) : null}
          </div>
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Globe
              size={28}
              aria-hidden="true"
              className="text-ink-secondary opacity-60"
            />
          </div>
        )}
      </div>

      <Field name="add-url-pricing" className="flex flex-col gap-1.5">
        <FieldLabel className="text-[14px] font-normal text-ink-secondary">
          Pricing
        </FieldLabel>
        <SegmentedControl
          value={pricing}
          onValueChange={(next) => {
            if (next) setPricing(next as PricingTier);
          }}
          className="grid grid-cols-2 gap-1 p-1 rounded-input bg-tint border border-hairline"
        >
          {PRICING_TIERS.map((tier) => (
            <SegmentedControlItem
              key={tier}
              value={tier}
              className="h-9 rounded-control text-[14px] font-medium text-ink-secondary cursor-pointer data-checked:bg-canvas data-checked:border data-checked:border-hairline data-checked:text-accent data-checked:font-semibold"
            >
              {PRICING_TIER_LABELS[tier]}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      </Field>

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="add-url-categories-input"
          className="text-[14px] font-normal text-ink-secondary"
        >
          Categories
        </label>
        <CategoryTokenInput
          value={categories}
          onChange={setCategories}
          suggestions={categorySuggestions}
          inputId="add-url-categories-input"
        />
      </div>

      {isCollectionContext ? (
        <div className="flex flex-col gap-1.5">
          <span className="text-[14px] font-normal text-ink-secondary">
            Collection
          </span>
          <Select
            items={collectionItems}
            value={collectionId}
            onValueChange={(value) => setCollectionId(value ?? NONE_VALUE)}
          >
            <SelectTrigger
              aria-label="Collection"
              className="h-11 w-full min-w-0 px-4 rounded-input bg-tint border border-hairline flex items-center justify-between text-[14px] font-medium text-ink cursor-pointer"
            >
              <SelectValue />
              <ChevronDown
                size={16}
                aria-hidden="true"
                className="text-ink-secondary"
              />
            </SelectTrigger>
            <SelectContent
              sideOffset={6}
              className="z-30 rounded-dialog bg-surface border border-hairline-strong p-1.5 shadow-[0_16px_40px_rgba(0,0,0,0.48)]"
            >
              {collectionItems.map((item) => (
                <SelectItem
                  key={item.value}
                  value={item.value}
                  className="h-9 px-3 rounded-control text-[14px] text-ink data-highlighted:bg-tint cursor-pointer"
                >
                  {item.label}
                  <SelectItemIndicator className="text-accent">
                    <Check size={16} aria-hidden="true" />
                  </SelectItemIndicator>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : null}

      <Textarea
        aria-label="Note"
        value={personalNote}
        onValueChange={setPersonalNote}
        placeholder="Add a personal note…"
        className="min-h-[72px] w-full px-4 py-3 rounded-input bg-tint border border-hairline-strong text-[14px] leading-[1.55] text-ink placeholder:text-ink-secondary resize-none"
      />

      <div className="flex items-center justify-end gap-3 pt-1">
        <button
          type="button"
          onClick={closeAddUrlModal}
          disabled={isSubmitting}
          className="h-10 px-4 rounded-control bg-transparent text-ink-secondary text-[14px] font-medium hover:text-ink cursor-pointer transition-colors disabled:cursor-not-allowed disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="h-10 px-5 rounded-control bg-accent text-accent-foreground text-[14px] font-medium hover:opacity-90 cursor-pointer transition-opacity disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? "Saving…" : "Add"}
        </button>
      </div>
    </form>
  );
}

export function AddUrlModal() {
  const { isAddUrlOpen, closeAddUrlModal, addUrlDefaultCollectionId } =
    useDeckStore();

  return (
    <Dialog
      open={isAddUrlOpen}
      onOpenChange={(open) => {
        if (!open) closeAddUrlModal();
      }}
    >
      <DialogBackdrop className="fixed inset-0 bg-scrim transition-opacity duration-150 data-starting-style:opacity-0 data-ending-style:opacity-0 motion-reduce:transition-none" />
      <DialogContent className="fixed top-1/2 left-1/2 m-0 flex w-[calc(100vw-32px)] max-w-[520px] -translate-x-1/2 -translate-y-1/2 flex-col gap-4 rounded-dialog border border-hairline-strong bg-canvas p-6 text-ink shadow-none outline-none transition-[opacity,scale] duration-150 data-starting-style:scale-95 data-starting-style:opacity-0 data-ending-style:scale-95 data-ending-style:opacity-0 motion-reduce:transition-none">
        <AddUrlForm key={addUrlDefaultCollectionId ?? NONE_VALUE} />
      </DialogContent>
    </Dialog>
  );
}
