"use client";

import {
  PRICING_TIERS,
  PRICING_TIER_LABELS,
  type LibraryWithCollections,
  type PricingTier,
} from "@uideck/shared";
import { Button } from "@ui-sdk/react/button";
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
  Menu,
  MenuContent,
  MenuItem,
  MenuItemIcon,
  MenuTrigger,
} from "@ui-sdk/react/menu";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import { Textarea } from "@ui-sdk/react/textarea";
import Image from "next/image";
import * as React from "react";
import { Edit, Folder, MoreH, Refresh, Trash, X } from "reicon-react";
import { ChangeCollectionPopover } from "@/features/collections/change-collection-popover";
import { cn } from "@/shared/lib/cn";
import { ConfirmDeleteDialog } from "@/shared/ui/confirm-delete-dialog";
import { CategoryTokenInput } from "./category-token-input";
import { useDeckStore } from "./deck-store";
import {
  collectCategorySuggestions,
  formatCollectionSummaryLabel,
} from "./vault-filters";

function parseStackInput(raw: string): string[] {
  const stack = raw
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
  return Array.from(
    new Map(stack.map((tag) => [tag.toLowerCase(), tag])).values(),
  );
}

function LibraryDetailContent({ library }: { library: LibraryWithCollections }) {
  const {
    collections,
    libraries,
    customCategories,
    updateLibrary,
    updateLibraryNote,
    refreshLibrarySnapshot,
    deleteLibrary,
  } = useDeckStore();

  const [mode, setMode] = React.useState<"view" | "edit">("view");
  const [isCollectionPopoverOpen, setCollectionPopoverOpen] =
    React.useState(false);
  const [isDeleteOpen, setDeleteOpen] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);
  const [saveError, setSaveError] = React.useState<string | null>(null);

  const [draftName, setDraftName] = React.useState("");
  const [draftUrl, setDraftUrl] = React.useState("");
  const [draftPricing, setDraftPricing] = React.useState<PricingTier>("free");
  const [draftCategories, setDraftCategories] = React.useState<string[]>([]);
  const [draftStack, setDraftStack] = React.useState("");
  const [draftNote, setDraftNote] = React.useState("");

  const categorySuggestions = React.useMemo(
    () => collectCategorySuggestions(libraries, customCategories),
    [libraries, customCategories],
  );

  function startEdit() {
    setDraftName(library.name);
    setDraftUrl(library.url);
    setDraftPricing(library.pricing);
    setDraftCategories(library.categories);
    setDraftStack(library.stack.join(", "));
    setDraftNote(library.personalNote ?? "");
    setSaveError(null);
    setCollectionPopoverOpen(false);
    setMode("edit");
  }

  function cancelEdit() {
    if (isSaving) return;
    setSaveError(null);
    setMode("view");
  }

  async function handleSave() {
    if (isSaving) return;
    setIsSaving(true);
    setSaveError(null);
    try {
      await updateLibrary(library.id, {
        name: draftName,
        url: draftUrl,
        pricing: draftPricing,
        categories: draftCategories.map((tag) => tag.trim()).filter(Boolean),
        stack: parseStackInput(draftStack),
        personalNote: draftNote,
      });
      setMode("view");
    } catch (error) {
      setSaveError(
        error instanceof Error ? error.message : "Failed to save changes",
      );
    } finally {
      setIsSaving(false);
    }
  }

  function handleMenuAction(action: string) {
    if (action === "edit") {
      startEdit();
    } else if (action === "collection") {
      setCollectionPopoverOpen(true);
    } else if (action === "delete") {
      setDeleteOpen(true);
    }
  }

  return (
    <DialogContent
      className={cn(
        "fixed top-4 right-4 bottom-4 left-auto sm:top-6 sm:right-6 sm:bottom-6 h-auto max-h-none m-0 w-[calc(100vw-32px)] max-w-[480px] rounded-sheet bg-canvas border border-hairline-strong text-ink outline-none overflow-y-auto flex flex-col transition-[opacity,transform,translate] duration-200 data-starting-style:translate-x-4 data-starting-style:opacity-0 data-ending-style:translate-x-4 data-ending-style:opacity-0 motion-reduce:transition-none",
        mode === "view" ? "p-7 sm:p-9 gap-8" : "px-7 py-7 sm:px-8 gap-5",
      )}
    >
      {mode === "view" ? (
        <>
          <div className="flex items-center justify-between gap-4">
            <div className="flex flex-col gap-1 min-w-0">
              <DialogTitle className="text-[18px] font-bold tracking-[-0.02em] text-ink truncate">
                {library.name}
              </DialogTitle>
              <span className="text-[14px] text-ink-secondary truncate">
                {library.domain}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <a
                href={library.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center justify-center rounded-control bg-accent px-4 text-[14px] font-medium text-accent-foreground hover:opacity-90"
              >
                Open
              </a>
              <Menu onAction={handleMenuAction}>
                <MenuTrigger
                  aria-label="Manage library"
                  className="size-8 rounded-control border border-transparent bg-transparent text-ink-secondary hover:bg-tint hover:text-ink data-open:bg-tint data-open:border-hairline-strong data-open:text-ink inline-flex items-center justify-center cursor-pointer"
                >
                  <MoreH size={16} />
                </MenuTrigger>
                <MenuContent
                  side="bottom"
                  align="end"
                  sideOffset={8}
                  className="w-[196px] rounded-input bg-surface border border-hairline-strong p-1.5 flex flex-col gap-0.5"
                >
                  <MenuItem
                    value="edit"
                    className="h-9 px-2.5 rounded-control flex items-center gap-2 text-[14px] text-ink cursor-pointer data-highlighted:bg-tint"
                  >
                    <MenuItemIcon>
                      <Edit size={16} />
                    </MenuItemIcon>
                    Edit details
                  </MenuItem>
                  <MenuItem
                    value="collection"
                    className="h-9 px-2.5 rounded-control flex items-center gap-2 text-[14px] text-ink cursor-pointer data-highlighted:bg-tint"
                  >
                    <MenuItemIcon>
                      <Folder size={16} />
                    </MenuItemIcon>
                    Change collection
                  </MenuItem>
                  <MenuItem
                    value="delete"
                    destructive
                    className="h-9 px-2.5 rounded-control flex items-center gap-2 text-[14px] text-destructive cursor-pointer data-highlighted:bg-tint"
                  >
                    <MenuItemIcon>
                      <Trash size={16} />
                    </MenuItemIcon>
                    Delete
                  </MenuItem>
                </MenuContent>
              </Menu>
              <DialogClose
                aria-label="Close"
                className="size-8 rounded-control border-0 bg-transparent text-ink-secondary hover:bg-tint hover:text-ink inline-flex items-center justify-center cursor-pointer"
              >
                <X size={16} />
              </DialogClose>
            </div>
          </div>

          <div className="w-full aspect-[16/10] rounded-card overflow-hidden bg-surface border border-hairline shrink-0">
            {library.screenshotUrl ? (
              <Image
                src={library.screenshotUrl}
                alt={`${library.name} preview`}
                width={800}
                height={500}
                className="w-full h-full object-cover object-top"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center px-4">
                <span className="max-w-full truncate text-[14px] font-medium text-ink-secondary">
                  {library.domain}
                </span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-[120px_1fr] gap-y-4 gap-x-4 text-[14px] items-center">
            <span className="text-ink-secondary">Pricing</span>
            <span className="font-medium text-ink">
              {PRICING_TIER_LABELS[library.pricing]}
            </span>

            <span className="text-ink-secondary">Stack</span>
            <span className="font-medium text-ink">
              {library.stack.length > 0 ? library.stack.join(" · ") : "—"}
            </span>

            <span className="text-ink-secondary">Collection</span>
            <div className="min-w-0">
              <ChangeCollectionPopover
                libraryId={library.id}
                selectedCollectionIds={library.collectionIds}
                open={isCollectionPopoverOpen}
                onOpenChange={setCollectionPopoverOpen}
                triggerLabel={formatCollectionSummaryLabel(
                  library.collectionIds,
                  collections,
                )}
              />
            </div>
          </div>

          <Field name="personalNote" className="flex flex-col gap-3">
            <FieldLabel className="text-[14px] font-normal text-ink-secondary">
              Note
            </FieldLabel>
            <Textarea
              value={library.personalNote ?? ""}
              onValueChange={(value) => updateLibraryNote(library.id, value)}
              placeholder="Add a personal note…"
              className="min-h-[96px] w-full rounded-input bg-tint border border-hairline px-4 py-3.5 text-[14px] leading-[1.6] text-ink placeholder:text-ink-secondary focus:border-hairline-strong focus:outline-none resize-y"
            />
          </Field>
        </>
      ) : (
        <>
          <div className="flex items-center justify-between gap-4">
            <DialogTitle className="text-[18px] font-bold tracking-[-0.02em] text-ink">
              Edit details
            </DialogTitle>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                type="button"
                onClick={cancelEdit}
                disabled={isSaving}
                className="h-9 px-3.5 rounded-control border-0 bg-transparent text-[14px] font-medium text-ink-secondary hover:bg-tint hover:text-ink cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={() => {
                  void handleSave();
                }}
                disabled={isSaving}
                className="h-9 px-4 rounded-control border-0 bg-accent text-[14px] font-medium text-accent-foreground hover:opacity-90 cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSaving ? "Saving…" : "Save"}
              </Button>
            </div>
          </div>

          {saveError ? (
            <p role="alert" className="text-[13px] text-destructive">
              {saveError}
            </p>
          ) : null}

          <div className="relative w-full h-[144px] rounded-card overflow-hidden bg-surface border border-hairline shrink-0">
            {library.screenshotUrl ? (
              <Image
                src={library.screenshotUrl}
                alt={`${library.name} preview`}
                width={800}
                height={500}
                className="w-full h-full object-cover object-top"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center px-4">
                <span className="max-w-full truncate text-[14px] font-medium text-ink-secondary">
                  {library.domain}
                </span>
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                void refreshLibrarySnapshot(library.id);
              }}
              disabled={library.enrichmentStatus === "pending"}
              className="absolute bottom-2.5 right-2.5 h-[30px] px-2.5 rounded-control bg-canvas/80 backdrop-blur-md border border-hairline-strong text-[12px] font-medium text-ink inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 disabled:cursor-default"
            >
              <Refresh
                size={13}
                className={
                  library.enrichmentStatus === "pending"
                    ? "animate-spin motion-reduce:animate-none"
                    : undefined
                }
              />
              {library.enrichmentStatus === "pending"
                ? "Refreshing…"
                : "Refresh snapshot"}
            </button>
          </div>

          <div className="flex flex-col gap-3.5">
            <Field name="edit-name" className="flex flex-col gap-2">
              <FieldLabel className="text-[14px] font-normal text-ink-secondary">
                Name
              </FieldLabel>
              <Input
                value={draftName}
                onValueChange={setDraftName}
                className="h-10 px-3.5 rounded-input bg-tint border border-hairline-strong text-[14px] font-medium text-ink"
              />
            </Field>

            <Field name="edit-url" className="flex flex-col gap-2">
              <FieldLabel className="text-[14px] font-normal text-ink-secondary">
                URL
              </FieldLabel>
              <Input
                type="url"
                value={draftUrl}
                onValueChange={setDraftUrl}
                className="h-10 px-3.5 rounded-input bg-tint border border-hairline-strong text-[14px] text-ink"
              />
            </Field>

            <Field name="edit-pricing" className="flex flex-col gap-2">
              <FieldLabel className="text-[14px] font-normal text-ink-secondary">
                Pricing
              </FieldLabel>
              <SegmentedControl
                value={draftPricing}
                onValueChange={(next) => {
                  if (next) setDraftPricing(next as PricingTier);
                }}
                className="grid grid-cols-3 gap-1 p-1 rounded-input bg-tint border border-hairline"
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

            <div className="flex flex-col gap-2">
              <label
                htmlFor="edit-categories-input"
                className="text-[14px] font-normal text-ink-secondary"
              >
                Categories
              </label>
              <CategoryTokenInput
                value={draftCategories}
                onChange={setDraftCategories}
                suggestions={categorySuggestions}
                inputId="edit-categories-input"
              />
            </div>

            <Field name="edit-stack" className="flex flex-col gap-2">
              <FieldLabel className="text-[14px] font-normal text-ink-secondary">
                Stack
              </FieldLabel>
              <Input
                value={draftStack}
                onValueChange={setDraftStack}
                placeholder="Tailwind, Motion, GSAP"
                className="h-10 px-3.5 rounded-input bg-tint border border-hairline-strong text-[14px] text-ink"
              />
            </Field>

            <Field name="edit-note" className="flex flex-col gap-2">
              <FieldLabel className="text-[14px] font-normal text-ink-secondary">
                Note
              </FieldLabel>
              <Textarea
                value={draftNote}
                onValueChange={setDraftNote}
                placeholder="Add a personal note…"
                className="min-h-[78px] px-3.5 py-3 rounded-input bg-tint border border-hairline-strong text-[14px] leading-[1.55] text-ink"
              />
            </Field>
          </div>
        </>
      )}

      <ConfirmDeleteDialog
        open={isDeleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete library"
        description={`"${library.name}" will be permanently removed from your deck and collections.`}
        confirmLabel="Delete"
        onConfirm={() => {
          setDeleteOpen(false);
          void deleteLibrary(library.id);
        }}
      />
    </DialogContent>
  );
}

export function LibraryDetailSheet() {
  const { activeLibrary, closeDetailSheet } = useDeckStore();

  return (
    <Dialog
      open={Boolean(activeLibrary)}
      onOpenChange={(next) => {
        if (!next) closeDetailSheet();
      }}
    >
      <DialogBackdrop className="fixed inset-0 bg-scrim transition-opacity duration-150 data-starting-style:opacity-0 data-ending-style:opacity-0 motion-reduce:transition-none" />
      {activeLibrary ? (
        <LibraryDetailContent key={activeLibrary.id} library={activeLibrary} />
      ) : null}
    </Dialog>
  );
}
