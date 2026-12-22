"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import type { Collection } from "@uideck/shared";
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import { Input } from "@ui-sdk/react/input";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import { Globe, X } from "reicon-react";
import { useDeckStore } from "@/features/vault/deck-store";
import { ensureUniqueCollectionSlug } from "@/features/vault/vault-filters";
import { cn } from "@/shared/lib/cn";
import { getPublicCollectionUrlPrefix } from "@/shared/lib/public-url";

type CollectionVisibility = "private" | "public";

interface NewCollectionFormProps {
  collections: Collection[];
  username: string;
  onCreate: (input: { name: string; isPublic: boolean }) => Promise<Collection>;
  onClose: () => void;
  onCreated: (slug: string) => void;
}

function NewCollectionForm({
  collections,
  username,
  onCreate,
  onClose,
  onCreated,
}: NewCollectionFormProps) {
  const [name, setName] = React.useState("");
  const [visibility, setVisibility] =
    React.useState<CollectionVisibility>("private");
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const trimmedName = name.trim();
  const isPublic = visibility === "public";
  const liveSlug = ensureUniqueCollectionSlug(
    trimmedName || "portfolio-2026",
    collections,
  );

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!trimmedName || isSubmitting) return;

    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      const created = await onCreate({ name: trimmedName, isPublic });
      onClose();
      onCreated(created.slug);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to create collection",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <DialogTitle className="text-[18px] font-bold tracking-[-0.02em] text-ink">
          New Collection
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
            placeholder="Portfolio 2026"
            autoFocus
            className="h-12 w-full rounded-input border border-hairline-strong bg-tint px-4 text-[16px] font-medium text-ink placeholder:text-ink-secondary focus:border-accent focus-visible:outline-none"
          />

          <SegmentedControl
            aria-label="Visibility"
            value={visibility}
            onValueChange={(next) => {
              if (next === "private" || next === "public") {
                setVisibility(next);
              }
            }}
            className="grid grid-cols-2 gap-1 rounded-input border border-hairline bg-tint p-1"
          >
            <SegmentedControlItem
              value="private"
              className="inline-flex h-9 cursor-pointer items-center justify-center rounded-control border border-transparent text-[14px] text-ink-secondary data-checked:border-hairline data-checked:bg-canvas data-checked:font-semibold data-checked:text-ink"
            >
              Private
            </SegmentedControlItem>
            <SegmentedControlItem
              value="public"
              className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-control border border-transparent text-[14px] text-ink-secondary data-checked:border-hairline data-checked:bg-canvas data-checked:font-semibold data-checked:text-accent"
            >
              <Globe size={16} />
              Public
            </SegmentedControlItem>
          </SegmentedControl>

          <p className="truncate px-1 text-[14px] text-ink-secondary">
            {getPublicCollectionUrlPrefix(username)}<span
              className={cn(
                isPublic ? "font-medium text-accent" : "text-ink-secondary",
              )}
            >
              {liveSlug}
            </span>
          </p>
          {errorMessage ? (
            <p role="alert" className="px-1 text-[13px] text-destructive">
              {errorMessage}
            </p>
          ) : null}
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
            {isSubmitting ? "Creating…" : "Create"}
          </button>
        </div>
      </form>
    </>
  );
}

export function NewCollectionModal() {
  const router = useRouter();
  const {
    isNewCollectionOpen,
    setNewCollectionOpen,
    collections,
    profile,
    createCollection,
  } = useDeckStore();

  return (
    <Dialog open={isNewCollectionOpen} onOpenChange={setNewCollectionOpen}>
      <DialogBackdrop className="fixed inset-0 bg-scrim transition-opacity duration-150 data-starting-style:opacity-0 data-ending-style:opacity-0 motion-reduce:transition-none" />
      <DialogContent className="fixed top-1/2 left-1/2 m-0 flex w-[calc(100vw-32px)] max-w-[440px] -translate-x-1/2 -translate-y-1/2 flex-col gap-7 rounded-dialog border border-hairline-strong bg-canvas max-h-[calc(100dvh-32px)] overflow-y-auto p-5 text-ink outline-none sm:p-7 transition-[opacity,scale] duration-150 data-starting-style:scale-95 data-starting-style:opacity-0 data-ending-style:scale-95 data-ending-style:opacity-0 motion-reduce:transition-none">
        <NewCollectionForm
          collections={collections}
          username={profile.username}
          onCreate={createCollection}
          onClose={() => setNewCollectionOpen(false)}
          onCreated={(createdSlug) =>
            router.push(`/vault/collections/${createdSlug}`)
          }
        />
      </DialogContent>
    </Dialog>
  );
}
