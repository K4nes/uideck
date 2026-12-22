"use client";

import * as React from "react";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@ui-sdk/react/popover";
import { Check, ChevronDown, ChevronUp, Globe, Search } from "reicon-react";
import { cn } from "@/shared/lib/cn";
import { useDeckStore } from "@/features/vault/deck-store";

export interface ChangeCollectionPopoverProps {
  libraryId: string;
  selectedCollectionIds: string[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  triggerLabel: string;
}

export function ChangeCollectionPopover({
  libraryId,
  selectedCollectionIds,
  open,
  onOpenChange,
  triggerLabel,
}: ChangeCollectionPopoverProps) {
  const { collections, libraries, toggleLibraryCollection } = useDeckStore();
  const [query, setQuery] = React.useState("");

  const counts = new Map<string, number>();
  for (const library of libraries) {
    for (const collectionId of library.collectionIds) {
      counts.set(collectionId, (counts.get(collectionId) ?? 0) + 1);
    }
  }

  const normalizedQuery = query.trim().toLowerCase();
  const filteredCollections = normalizedQuery
    ? collections.filter((collection) =>
        collection.name.toLowerCase().includes(normalizedQuery),
      )
    : collections;

  function handleOpenChange(next: boolean) {
    if (!next) setQuery("");
    onOpenChange(next);
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger className="inline-flex h-auto items-center gap-1.5 border-0 bg-transparent p-0 text-[14px] font-medium text-accent hover:opacity-85 cursor-pointer">
        {triggerLabel}
        {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
      </PopoverTrigger>
      <PopoverContent
        side="bottom"
        align="start"
        sideOffset={8}
        collisionPadding={16}
        className="w-[min(272px,calc(100vw-32px))] rounded-card bg-surface border border-hairline-strong p-1.5 flex flex-col gap-1 shadow-none"
      >
        <PopoverTitle className="sr-only">Change collection</PopoverTitle>
        <div className="h-9 px-2.5 border-b border-hairline flex items-center gap-2 mb-0.5">
          <Search size={15} className="shrink-0 text-ink-secondary" />
          <input
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Find collection…"
            aria-label="Find collection"
            className="w-full bg-transparent text-[13px] text-ink placeholder:text-ink-secondary focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-0.5 max-h-[240px] overflow-y-auto">
          {filteredCollections.length === 0 ? (
            <p className="px-2.5 py-3 text-[13px] text-ink-secondary">
              No collections found
            </p>
          ) : (
            filteredCollections.map((collection) => {
              const isSelected = selectedCollectionIds.includes(collection.id);
              return (
                <button
                  key={collection.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() =>
                    toggleLibraryCollection(libraryId, collection.id)
                  }
                  className={cn(
                    "h-9 w-full px-2.5 rounded-control flex items-center justify-between gap-3 text-left cursor-pointer transition-colors",
                    isSelected ? "bg-tint" : "hover:bg-tint/60",
                  )}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="w-[15px] shrink-0 inline-flex items-center justify-center text-accent">
                      {isSelected ? <Check size={15} /> : null}
                    </span>
                    <span
                      className={cn(
                        "truncate text-[14px] text-ink",
                        isSelected && "font-medium",
                      )}
                    >
                      {collection.name}
                    </span>
                    {collection.isPublic ? (
                      <Globe
                        size={13}
                        className="shrink-0 text-accent"
                        aria-label="Public"
                      />
                    ) : null}
                  </span>
                  <span className="shrink-0 text-[12px] text-ink-secondary tabular-nums">
                    {counts.get(collection.id) ?? 0}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
