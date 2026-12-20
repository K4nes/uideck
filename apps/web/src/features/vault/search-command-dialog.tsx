"use client";

import { PRICING_TIER_LABELS } from "@uideck/shared";
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import { Command } from "cmdk";
import Image from "next/image";
import * as React from "react";
import { ArrowUpRight, Search, X } from "reicon-react";
import { useDeckStore } from "./deck-store";
import { searchLibraries } from "./vault-filters";

export function SearchCommandDialog() {
  const { isSearchOpen, setSearchOpen, libraries, openDetailSheet } =
    useDeckStore();
  const [query, setQuery] = React.useState("");
  const [selectedValue, setSelectedValue] = React.useState("");

  const results = React.useMemo(
    () => searchLibraries(libraries, query),
    [libraries, query],
  );

  const activeValue = results.some((library) => library.id === selectedValue)
    ? selectedValue
    : (results[0]?.id ?? "");

  function handleOpenChange(next: boolean) {
    if (!next) {
      setQuery("");
      setSelectedValue("");
    }
    setSearchOpen(next);
  }

  function handleSelect(libraryId: string) {
    openDetailSheet(libraryId);
    setSearchOpen(false);
  }

  function handleCommandKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault();
      const target =
        results.find((library) => library.id === activeValue) ??
        results[0] ??
        null;
      if (target) {
        window.open(target.url, "_blank", "noopener,noreferrer");
      }
      setSearchOpen(false);
    }
  }

  return (
    <Dialog open={isSearchOpen} onOpenChange={handleOpenChange}>
      <DialogBackdrop className="fixed inset-0 bg-scrim transition-opacity duration-150 data-starting-style:opacity-0 data-ending-style:opacity-0 motion-reduce:transition-none" />
      <DialogContent className="fixed top-[14%] left-1/2 right-auto bottom-auto h-auto max-h-none m-0 w-[calc(100vw-32px)] max-w-[640px] -translate-x-1/2 rounded-dialog bg-canvas border border-hairline-strong p-6 text-ink outline-none">
        <DialogTitle className="sr-only">Search libraries</DialogTitle>
        <Command
          shouldFilter={false}
          value={activeValue}
          onValueChange={setSelectedValue}
          onKeyDown={handleCommandKeyDown}
          className="flex w-full flex-col bg-transparent"
        >
          <div className="h-12 px-4 rounded-input bg-tint border border-hairline flex items-center justify-between gap-3 mb-5">
            <Search size={18} className="shrink-0 text-ink-secondary" />
            <Command.Input
              value={query}
              onValueChange={setQuery}
              placeholder="Search libraries, components, notes…"
              className="flex-1 bg-transparent border-0 p-0 text-[16px] text-ink placeholder:text-ink-secondary focus:outline-none"
            />
            <DialogClose
              aria-label="Close"
              className="size-8 shrink-0 rounded-control border-0 bg-transparent text-ink-secondary hover:bg-canvas hover:text-ink inline-flex items-center justify-center cursor-pointer"
            >
              <X size={16} />
            </DialogClose>
          </div>

          <Command.List className="max-h-[380px] overflow-y-auto">
            <Command.Empty className="py-10 text-center text-[14px] text-ink-secondary">
              No matching libraries
            </Command.Empty>
            <div className="flex flex-col gap-2">
              {results.map((library) => (
                <Command.Item
                  key={library.id}
                  value={library.id}
                  onSelect={() => handleSelect(library.id)}
                  className="group flex items-center justify-between gap-4 px-4 py-3 rounded-input cursor-pointer data-[selected=true]:bg-tint transition-colors"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    {library.screenshotUrl ? (
                      <Image
                        src={library.screenshotUrl}
                        alt=""
                        width={64}
                        height={40}
                        className="w-16 h-10 rounded-control object-cover object-top border border-hairline shrink-0"
                      />
                    ) : (
                      <div className="w-16 h-10 rounded-control bg-tint border border-hairline shrink-0" />
                    )}
                    <div className="flex flex-col min-w-0">
                      <span className="text-[16px] font-semibold text-ink truncate">
                        {library.name}
                      </span>
                      <span className="text-[14px] text-ink-secondary truncate">
                        {library.domain}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-[14px] text-ink-secondary group-data-[selected=true]:text-accent group-data-[selected=true]:font-medium">
                      {PRICING_TIER_LABELS[library.pricing]}
                    </span>
                    <ArrowUpRight
                      size={18}
                      className="text-accent opacity-0 group-data-[selected=true]:opacity-100"
                    />
                  </div>
                </Command.Item>
              ))}
            </div>
          </Command.List>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
