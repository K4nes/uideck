"use client";

import * as React from "react";
import type { Collection } from "@uideck/shared";
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import { Input } from "@ui-sdk/react/input";
import { Globe, X } from "reicon-react";
import { useDeckStore } from "@/features/vault/deck-store";
import { ensureUniqueCollectionSlug } from "@/features/vault/vault-filters";
import { getPublicCollectionUrlPrefix } from "@/shared/lib/public-url";

export interface RenameCollectionModalProps {
  collection: Collection;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRenamed: (nextSlug: string) => void;
}

interface RenameCollectionFormProps {
  collection: Collection;
  collections: Collection[];
  username: string;
  onRename: (
    collectionId: string,
    name: string,
  ) => Promise<Collection | null>;
  onClose: () => void;
  onRenamed: (nextSlug: string) => void;
}

function RenameCollectionForm({
  collection,
  collections,
  username,
  onRename,
  onClose,
  onRenamed,
}: RenameCollectionFormProps) {
  const [name, setName] = React.useState(collection.name);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const trimmedName = name.trim();
  const nextSlug = ensureUniqueCollectionSlug(
    trimmedName || collection.name,
    collections,
    collection.id,
  );

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!trimmedName || isSubmitting) return;

    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      const updated = await onRename(collection.id, trimmedName);
      onClose();
      onRenamed(updated?.slug ?? nextSlug);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to rename collection",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <DialogTitle className="text-[18px] font-bold tracking-[-0.02em] text-ink">
          Rename collection
        </DialogTitle>
        <DialogClose
          aria-label="Close"
          className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-control border-0 bg-transparent p-0 text-ink-secondary transition-colors hover:bg-tint hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent [&>svg]:size-[18px]"
        >
          <X size={18} />
        </DialogClose>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-7">
        <div className="flex flex-col gap-3">
          <Input
            aria-label="Collection name"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              if (errorMessage) setErrorMessage(null);
            }}
            autoFocus
            className="h-12 w-full rounded-input border border-accent bg-tint px-4 text-[16px] font-medium text-ink focus-visible:outline-none"
          />

          <div className="flex min-w-0 flex-col gap-1 px-1">
            <div className="flex min-w-0 items-center gap-1.5 text-[14px] text-ink-secondary">
              <Globe size={14} className="shrink-0 text-accent" />
              <span className="truncate">
                {getPublicCollectionUrlPrefix(username)}<span className="font-medium text-ink">
                  {nextSlug}
                </span>
              </span>
            </div>
            {collection.isPublic ? (
              <span className="pl-5 text-[12px] text-ink-secondary">
                Public link updates when saved.
              </span>
            ) : null}
            {errorMessage ? (
              <span role="alert" className="px-1 text-[13px] text-destructive">
                {errorMessage}
              </span>
            ) : null}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="inline-flex h-10 cursor-pointer items-center justify-center rounded-control border-0 bg-transparent px-4 text-[14px] font-medium text-ink-secondary transition-colors hover:bg-tint hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!trimmedName || isSubmitting}
            className="inline-flex h-10 cursor-pointer items-center justify-center rounded-control border-0 bg-accent-solid px-5 text-[14px] font-medium text-accent-foreground transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isSubmitting ? "Saving…" : "Save"}
          </button>
        </div>
      </form>
    </>
  );
}

export function RenameCollectionModal({
  collection,
  open,
  onOpenChange,
  onRenamed,
}: RenameCollectionModalProps) {
  const { collections, profile, renameCollection } = useDeckStore();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogBackdrop className="fixed inset-0 bg-scrim transition-opacity duration-150 data-starting-style:opacity-0 data-ending-style:opacity-0 motion-reduce:transition-none" />
      <DialogContent className="fixed top-1/2 left-1/2 m-0 flex w-[calc(100vw-32px)] max-w-[440px] -translate-x-1/2 -translate-y-1/2 flex-col gap-7 rounded-dialog border border-hairline-strong bg-canvas max-h-[calc(100dvh-32px)] overflow-y-auto p-5 text-ink outline-none sm:p-7 transition-[opacity,scale] duration-150 data-starting-style:scale-95 data-starting-style:opacity-0 data-ending-style:scale-95 data-ending-style:opacity-0 motion-reduce:transition-none">
        <RenameCollectionForm
          collection={collection}
          collections={collections}
          username={profile.username}
          onRename={renameCollection}
          onClose={() => onOpenChange(false)}
          onRenamed={onRenamed}
        />
      </DialogContent>
    </Dialog>
  );
}
