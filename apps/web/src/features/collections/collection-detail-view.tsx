"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { PricingTier } from "@uideck/shared";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuItemIcon,
  MenuTrigger,
} from "@ui-sdk/react/menu";
import { Switch, SwitchThumb } from "@ui-sdk/react/switch";
import {
  ArrowLeft,
  Check,
  Edit,
  Layers,
  Link as LinkIcon,
  MoreH,
  Trash,
} from "reicon-react";
import { ConfirmDeleteDialog } from "@/shared/ui/confirm-delete-dialog";
import { useDeckStore } from "@/features/vault/deck-store";
import { LibraryCard } from "@/features/vault/library-card";
import { PricingFilterPopover } from "@/features/vault/pricing-filter-popover";
import { filterLibraries } from "@/features/vault/vault-filters";
import { RenameCollectionModal } from "./rename-collection-modal";

export interface CollectionDetailViewProps {
  slug: string;
}

export function CollectionDetailView({ slug }: CollectionDetailViewProps) {
  const router = useRouter();
  const {
    collections,
    libraries,
    profile,
    openDetailSheet,
    openAddUrlModal,
    toggleCollectionPublic,
    deleteCollection,
  } = useDeckStore();

  const [selectedPricing, setSelectedPricing] = React.useState<PricingTier[]>(
    [],
  );
  const [copied, setCopied] = React.useState(false);
  const [isRenameOpen, setIsRenameOpen] = React.useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = React.useState(false);
  const copyTimerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const collection = collections.find((item) => item.slug === slug);

  const collectionLibraries = React.useMemo(
    () =>
      collection
        ? filterLibraries(libraries, { collectionId: collection.id })
        : [],
    [collection, libraries],
  );

  const filteredLibraries = React.useMemo(
    () => filterLibraries(collectionLibraries, { pricing: selectedPricing }),
    [collectionLibraries, selectedPricing],
  );

  async function handleCopyLink() {
    if (!collection) return;

    const url = `${window.location.origin}/u/${profile.username}/${collection.slug}`;
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(url).catch(() => undefined);
    }

    setCopied(true);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => setCopied(false), 1800);
  }

  if (!collection) {
    return (
      <div className="mx-auto flex min-h-[58vh] max-w-[1440px] flex-col items-center justify-center gap-4 px-6 lg:px-12">
        <p className="text-[16px] font-medium text-ink-secondary">
          Collection not found
        </p>
        <Link
          href="/vault/collections"
          className="inline-flex items-center gap-1 rounded-control text-[14px] font-medium text-accent no-underline hover:opacity-80"
        >
          <ArrowLeft size={18} />
          Back to Collections
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-6 pt-4 pb-8 lg:px-12">
        <div className="flex min-w-0 items-center gap-4">
          <Link
            href="/vault/collections"
            className="inline-flex shrink-0 items-center gap-1 rounded-control text-[14px] font-medium text-ink-secondary no-underline transition-colors hover:text-ink"
          >
            <ArrowLeft size={18} />
            Collections
          </Link>
          <h1 className="truncate text-[18px] font-bold tracking-[-0.02em] text-ink">
            {collection.name}
          </h1>
          <span className="text-[14px] font-medium text-accent tabular-nums">
            {collectionLibraries.length}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2.5 pr-2 text-[14px] font-medium text-ink">
            <Switch
              checked={collection.isPublic}
              onCheckedChange={(checked) => {
                void toggleCollectionPublic(collection.id, checked);
              }}
              className="relative inline-flex h-5 w-9 items-center rounded-full border border-hairline-strong bg-tint p-0.5 transition-colors data-checked:border-accent data-checked:bg-accent"
            >
              <SwitchThumb className="ms-0 size-4 rounded-full bg-ink transition-transform data-checked:translate-x-4" />
            </Switch>
            Public
          </label>

          {collection.isPublic ? (
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-control border border-hairline-strong bg-tint pl-3 pr-3.5 text-[14px] font-medium text-accent transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              {copied ? <Check size={16} /> : <LinkIcon size={16} />}
              {copied ? "Copied" : "Copy link"}
            </button>
          ) : null}

          {collectionLibraries.length > 0 ? (
            <PricingFilterPopover
              selectedPricing={selectedPricing}
              onSelectedPricingChange={setSelectedPricing}
            />
          ) : null}

          <Menu>
            <MenuTrigger
              aria-label="Collection actions"
              className="inline-flex size-9 cursor-pointer items-center justify-center rounded-control border border-hairline-strong bg-tint p-0 text-ink-secondary transition-colors hover:bg-surface hover:text-ink data-open:text-ink [&>svg]:size-[18px]"
            >
              <MoreH size={18} />
            </MenuTrigger>
            <MenuContent
              side="bottom"
              align="end"
              sideOffset={8}
              className="flex w-[200px] flex-col gap-0.5 rounded-input border border-hairline-strong bg-surface p-1.5"
            >
              <MenuItem
                value="rename"
                onSelect={() => setIsRenameOpen(true)}
                className="flex h-9 cursor-pointer items-center gap-2 rounded-control px-2.5 text-[14px] font-medium text-ink outline-none data-highlighted:bg-tint"
              >
                <MenuItemIcon>
                  <Edit size={16} />
                </MenuItemIcon>
                Rename
              </MenuItem>
              <MenuItem
                value="delete"
                destructive
                onSelect={() => setIsDeleteOpen(true)}
                className="flex h-9 cursor-pointer items-center gap-2 rounded-control px-2.5 text-[14px] font-medium text-destructive outline-none data-highlighted:bg-destructive/10"
              >
                <MenuItemIcon>
                  <Trash size={16} />
                </MenuItemIcon>
                Delete collection
              </MenuItem>
            </MenuContent>
          </Menu>
        </div>
      </div>

      <div className="mx-auto max-w-[1440px] px-6 pb-12 lg:px-12">
        {collectionLibraries.length === 0 ? (
          <div className="flex min-h-[58vh] flex-col items-center justify-center gap-6">
            <div className="flex size-14 items-center justify-center rounded-card border border-hairline bg-tint">
              <Layers size={24} className="text-ink-secondary" />
            </div>
            <p className="text-[16px] font-medium text-ink-secondary">
              No libraries yet
            </p>
            <button
              type="button"
              onClick={() => openAddUrlModal(collection.id)}
              className="inline-flex h-10 cursor-pointer items-center justify-center rounded-control bg-accent px-5 text-[14px] font-medium text-accent-foreground transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              Add
            </button>
          </div>
        ) : filteredLibraries.length === 0 ? (
          <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4">
            <p className="text-[16px] font-medium text-ink-secondary">
              No matching libraries
            </p>
            <button
              type="button"
              onClick={() => setSelectedPricing([])}
              className="inline-flex h-10 cursor-pointer items-center justify-center rounded-control border border-hairline-strong bg-tint px-4 text-[14px] font-medium text-ink transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-9 sm:grid-cols-2 lg:grid-cols-3">
            {filteredLibraries.map((library, index) => (
              <LibraryCard
                key={library.id}
                library={library}
                onSelect={openDetailSheet}
                eager={index < 3}
              />
            ))}
          </div>
        )}
      </div>

      <RenameCollectionModal
        collection={collection}
        open={isRenameOpen}
        onOpenChange={setIsRenameOpen}
        onRenamed={(nextSlug) =>
          router.replace(`/vault/collections/${nextSlug}`)
        }
      />

      <ConfirmDeleteDialog
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        title="Delete collection"
        description={`"${collection.name}" will be deleted. Libraries inside it stay in your vault.`}
        confirmLabel="Delete"
        onConfirm={() => {
          setIsDeleteOpen(false);
          void deleteCollection(collection.id);
          router.push("/vault/collections");
        }}
      />
    </>
  );
}
