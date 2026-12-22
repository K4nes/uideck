"use client";

import { Input } from "@ui-sdk/react/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@ui-sdk/react/popover";
import * as React from "react";
import { Check, Edit, Plus, Trash, X } from "reicon-react";
import { ConfirmDeleteDialog } from "@/shared/ui/confirm-delete-dialog";
import { cn } from "@/shared/lib/cn";
import type { CategoryRecord } from "./deck-store";
import type { CategoryTabItem } from "./vault-filters";

export interface ManageableCategoryItem extends CategoryTabItem {
  id: string | null;
}

export interface NewCategoryPopoverProps {
  existingCategories: ManageableCategoryItem[];
  activeCategory: string;
  onCreateCategory: (name: string) => Promise<string>;
  onRenameCategory: (id: string, name: string) => Promise<CategoryRecord>;
  onDeleteCategory: (id: string) => Promise<void>;
  onSelectCategory: (name: string) => void;
  onCategoryCreated?: (name: string) => void;
  onCategoryRenamed?: (previousName: string, nextName: string) => void;
  onCategoryDeleted?: (name: string) => void;
}

interface DeleteTarget {
  id: string;
  name: string;
  count: number;
}

export function NewCategoryPopover({
  existingCategories,
  activeCategory,
  onCreateCategory,
  onRenameCategory,
  onDeleteCategory,
  onSelectCategory,
  onCategoryCreated,
  onCategoryRenamed,
  onCategoryDeleted,
}: NewCategoryPopoverProps) {
  const [open, setOpen] = React.useState(false);
  const [draft, setDraft] = React.useState("");
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [editDraft, setEditDraft] = React.useState("");
  const [editError, setEditError] = React.useState<string | null>(null);
  const [isRenaming, setIsRenaming] = React.useState(false);

  const [deleteTarget, setDeleteTarget] = React.useState<DeleteTarget | null>(
    null,
  );
  const [deleteError, setDeleteError] = React.useState<string | null>(null);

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

  function cancelEdit() {
    setEditingId(null);
    setEditDraft("");
    setEditError(null);
  }

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (!nextOpen) {
      resetDraft();
      cancelEdit();
      setDeleteError(null);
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
      onCategoryCreated?.(created);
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

  function startEdit(category: ManageableCategoryItem) {
    if (!category.id) return;
    setEditingId(category.id);
    setEditDraft(category.name);
    setEditError(null);
    setDeleteError(null);
  }

  async function handleRenameSubmit(
    event: React.FormEvent<HTMLFormElement>,
    category: ManageableCategoryItem,
  ) {
    event.preventDefault();
    event.stopPropagation();
    if (!category.id || isRenaming) return;

    const normalized = editDraft.replace(/\s+/g, " ").trim();
    if (!normalized) {
      setEditError("Enter a category name");
      return;
    }
    if (normalized.length > 40) {
      setEditError("Max 40 characters");
      return;
    }
    const key = normalized.toLowerCase();
    const isDuplicate = existingCategories.some(
      (other) =>
        other.id !== category.id && other.name.trim().toLowerCase() === key,
    );
    if (isDuplicate) {
      setEditError("Category already exists");
      return;
    }

    setIsRenaming(true);
    setEditError(null);
    try {
      const updated = await onRenameCategory(category.id, normalized);
      if (activeCategory.toLowerCase() === category.name.toLowerCase()) {
        onSelectCategory(updated.name);
      }
      onCategoryRenamed?.(category.name, updated.name);
      cancelEdit();
    } catch (error) {
      setEditError(
        error instanceof Error ? error.message : "Failed to rename category",
      );
    } finally {
      setIsRenaming(false);
    }
  }

  async function handleConfirmDelete() {
    const target = deleteTarget;
    if (!target) return;
    setDeleteError(null);
    try {
      await onDeleteCategory(target.id);
      if (activeCategory.toLowerCase() === target.name.toLowerCase()) {
        onSelectCategory("All");
      }
      onCategoryDeleted?.(target.name);
    } catch (error) {
      setDeleteError(
        error instanceof Error ? error.message : "Failed to delete category",
      );
    } finally {
      setDeleteTarget(null);
    }
  }

  const deleteDescription = deleteTarget
    ? deleteTarget.count > 0
      ? `Delete "${deleteTarget.name}"? It will be removed from ${deleteTarget.count} ${deleteTarget.count === 1 ? "library" : "libraries"}. Your libraries won't be deleted.`
      : `Delete "${deleteTarget.name}"? This cannot be undone.`
    : "";

  return (
    <>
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
          collisionPadding={16}
          className="w-[288px] max-w-[calc(100vw-32px)] rounded-card bg-surface border border-hairline-strong p-3 flex flex-col gap-3 shadow-none transition-[opacity,scale] duration-150 data-starting-style:scale-96 data-starting-style:opacity-0 data-ending-style:scale-96 data-ending-style:opacity-0 motion-reduce:transition-none"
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
                className="h-8 px-3.5 rounded-control bg-accent-solid text-[13px] font-medium text-accent-foreground hover:opacity-90 cursor-pointer transition-opacity disabled:opacity-45 disabled:cursor-not-allowed"
              >
                {isSubmitting ? "Creating…" : "Create"}
              </button>
            </div>
          </form>

          {deleteError ? (
            <p
              role="alert"
              className="text-[12px] text-destructive px-0.5 border-t border-hairline pt-2"
            >
              {deleteError}
            </p>
          ) : null}

          {existingCategories.length > 0 ? (
            <div className="pt-2 border-t border-hairline flex flex-col gap-0.5 max-h-[200px] overflow-y-auto overscroll-contain">
              {existingCategories.map((category) => {
                const isSelected =
                  activeCategory.toLowerCase() === category.name.toLowerCase();
                const categoryId = category.id;
                const isEditing = categoryId !== null && editingId === categoryId;

                if (isEditing) {
                  return (
                    <div key={category.name} className="flex flex-col">
                      <form
                        onSubmit={(event) =>
                          void handleRenameSubmit(event, category)
                        }
                        className="flex items-center gap-1"
                      >
                        <Input
                          aria-label={`Rename ${category.name}`}
                          value={editDraft}
                          onValueChange={(value) => {
                            setEditDraft(value);
                            if (editError) setEditError(null);
                          }}
                          autoComplete="off"
                          autoFocus
                          aria-invalid={editError ? true : undefined}
                          onKeyDown={(event) => {
                            if (event.key === "Escape") {
                              event.preventDefault();
                              event.stopPropagation();
                              cancelEdit();
                              return;
                            }
                            if (event.key === "Enter") {
                              event.preventDefault();
                              event.stopPropagation();
                              event.currentTarget.form?.requestSubmit();
                            }
                          }}
                          className="min-w-0 flex-1 h-8 px-2 rounded-control bg-tint border border-hairline-strong outline-none focus:outline-none focus-visible:outline-none focus:border-accent text-[13px] text-ink"
                        />
                        <button
                          type="submit"
                          aria-label={`Save ${category.name}`}
                          disabled={isRenaming}
                          className="size-6 shrink-0 rounded-[6px] inline-flex items-center justify-center text-accent hover:bg-tint light:hover:bg-ink/[0.05] cursor-pointer transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
                        >
                          <Check size={14} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          aria-label="Cancel rename"
                          onClick={cancelEdit}
                          disabled={isRenaming}
                          className="size-6 shrink-0 rounded-[6px] inline-flex items-center justify-center text-ink-secondary hover:text-ink hover:bg-tint cursor-pointer transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
                        >
                          <X size={14} aria-hidden="true" />
                        </button>
                      </form>
                      {editError ? (
                        <p
                          role="alert"
                          className="text-[12px] text-destructive px-0.5 pt-1"
                        >
                          {editError}
                        </p>
                      ) : null}
                    </div>
                  );
                }

                return (
                  <div
                    key={category.name}
                    className={cn(
                      "group h-8 rounded-control flex items-center gap-1 hover:bg-tint light:hover:bg-ink/[0.05] transition-colors",
                      isSelected && "bg-tint light:bg-ink/[0.05]",
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectCategory(category.name);
                        handleOpenChange(false);
                      }}
                      className={cn(
                        "min-w-0 flex-1 h-8 pl-2 pr-1 rounded-control flex items-center justify-between gap-3 text-left text-[14px] cursor-pointer",
                        isSelected ? "font-semibold text-ink" : "text-ink",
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

                    {categoryId !== null ? (
                      <div className="flex items-center gap-0.5 pr-1 shrink-0 opacity-70 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 transition-opacity">
                        <button
                          type="button"
                          aria-label={`Rename ${category.name}`}
                          onClick={() => startEdit(category)}
                          className="size-6 rounded-[6px] inline-flex items-center justify-center text-ink-secondary hover:text-ink hover:bg-surface/80 cursor-pointer transition-colors"
                        >
                          <Edit size={14} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${category.name}`}
                          onClick={() => {
                            setDeleteError(null);
                            cancelEdit();
                            setDeleteTarget({
                              id: categoryId,
                              name: category.name,
                              count: category.count,
                            });
                          }}
                          className="size-6 rounded-[6px] inline-flex items-center justify-center text-destructive/80 hover:text-destructive hover:bg-destructive/10 cursor-pointer transition-colors"
                        >
                          <Trash size={14} aria-hidden="true" />
                        </button>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          ) : null}
        </PopoverContent>
      </Popover>

      <ConfirmDeleteDialog
        open={deleteTarget !== null}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setDeleteTarget(null);
        }}
        title="Delete category"
        description={deleteDescription}
        confirmLabel="Delete"
        onConfirm={() => {
          void handleConfirmDelete();
        }}
      />
    </>
  );
}
