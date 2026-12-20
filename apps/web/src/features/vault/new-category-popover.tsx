"use client";

import { Input } from "@ui-sdk/react/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@ui-sdk/react/popover";
import * as React from "react";
import { Plus } from "reicon-react";
import { cn } from "@/shared/lib/cn";
import type { CategoryTabItem } from "./vault-filters";

export interface NewCategoryPopoverProps {
  existingCategories: CategoryTabItem[];
  activeCategory: string;
  onCreateCategory: (name: string) => Promise<string>;
  onSelectCategory: (name: string) => void;
}

export function NewCategoryPopover({
  existingCategories,
  activeCategory,
  onCreateCategory,
  onSelectCategory,
}: NewCategoryPopoverProps) {
  const [open, setOpen] = React.useState(false);
  const [draft, setDraft] = React.useState("");
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const normalizedDraft = draft.replace(/\s+/g, " ").trim();
  const duplicate =
    normalizedDraft.length > 0 &&
    existingCategories.some(
      (item) => item.name.toLowerCase() === normalizedDraft.toLowerCase(),
    );

  function resetDraft() {
    setDraft("");
    setErrorMessage(null);
  }

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (!nextOpen) {
      resetDraft();
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;
    if (!normalizedDraft) {
      setErrorMessage("Enter a category name");
      return;
    }
    if (normalizedDraft.length > 40) {
      setErrorMessage("Max 40 characters");
      return;
    }
    if (duplicate) {
      setErrorMessage("Category already exists");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      const created = await onCreateCategory(normalizedDraft);
      onSelectCategory(created);
      resetDraft();
      setOpen(false);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to create category",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger
        aria-label="New category"
        className="size-8 shrink-0 rounded-control bg-transparent border border-hairline-strong inline-flex items-center justify-center text-ink-secondary hover:bg-tint hover:text-ink data-open:bg-tint data-open:border-accent data-open:text-accent cursor-pointer transition-colors"
      >
        <Plus size={16} aria-hidden="true" />
      </PopoverTrigger>

      <PopoverContent
        side="bottom"
        align="start"
        sideOffset={8}
        className="w-[272px] max-w-none rounded-card bg-surface border border-hairline-strong p-3 flex flex-col gap-3 shadow-[0_16px_40px_rgba(0,0,0,0.48)] transition-[opacity,scale] duration-150 data-starting-style:scale-96 data-starting-style:opacity-0 data-ending-style:scale-96 data-ending-style:opacity-0 motion-reduce:transition-none"
      >
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div className="flex flex-col gap-2">
            <Input
              aria-label="Category name"
              value={draft}
              onValueChange={(value) => {
                setDraft(value);
                if (errorMessage) setErrorMessage(null);
              }}
              placeholder="New category"
              autoComplete="off"
              autoFocus
              aria-invalid={errorMessage ? true : undefined}
              className="h-10 px-3 rounded-input bg-tint border border-hairline-strong outline-none focus:outline-none focus-visible:outline-none focus:border-accent text-[14px] text-ink placeholder:text-ink-secondary"
            />
            {errorMessage ? (
              <p role="alert" className="text-[12px] text-destructive px-0.5">
                {errorMessage}
              </p>
            ) : null}
          </div>

          {normalizedDraft.length > 0 && !duplicate ? (
            <div className="h-8 px-2 rounded-control flex items-center justify-between gap-3 text-[14px]">
              <span className="truncate font-medium text-ink">
                {normalizedDraft}
              </span>
              <span className="shrink-0 text-[13px] text-ink-secondary tabular-nums">
                0
              </span>
            </div>
          ) : null}

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => handleOpenChange(false)}
              disabled={isSubmitting}
              className="h-8 px-3 rounded-control bg-transparent text-[13px] font-medium text-ink-secondary hover:bg-tint hover:text-ink cursor-pointer transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!normalizedDraft || duplicate || isSubmitting}
              className="h-8 px-3.5 rounded-control bg-accent text-[13px] font-medium text-accent-foreground hover:opacity-90 cursor-pointer transition-opacity disabled:opacity-45 disabled:cursor-not-allowed"
            >
              {isSubmitting ? "Creating…" : "Create"}
            </button>
          </div>
        </form>

        {existingCategories.length > 0 ? (
          <div className="pt-2 border-t border-hairline flex flex-col gap-0.5 max-h-[200px] overflow-y-auto overscroll-contain">
            {existingCategories.map((category) => {
              const isSelected =
                activeCategory.toLowerCase() === category.name.toLowerCase();
              return (
                <button
                  key={category.name}
                  type="button"
                  onClick={() => {
                    onSelectCategory(category.name);
                    handleOpenChange(false);
                  }}
                  className={cn(
                    "h-8 w-full px-2 rounded-control flex items-center justify-between gap-3 text-left text-[14px] hover:bg-tint cursor-pointer transition-colors",
                    isSelected ? "bg-tint font-semibold text-ink" : "text-ink",
                  )}
                >
                  <span className="truncate">{category.name}</span>
                  <span
                    className={cn(
                      "shrink-0 text-[13px] tabular-nums",
                      isSelected ? "text-accent" : "text-ink-secondary",
                    )}
                  >
                    {category.count}
                  </span>
                </button>
              );
            })}
          </div>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}
