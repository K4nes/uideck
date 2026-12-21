"use client";

import * as React from "react";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@ui-sdk/react/popover";
import { Check, ChevronDown, ChevronUp, Search } from "reicon-react";
import { cn } from "@/shared/lib/cn";
import { useDeckStore } from "./deck-store";
import { collectCategorySuggestions } from "./vault-filters";

export interface ChangeCategoriesPopoverProps {
  libraryId: string;
  selectedCategories: string[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  triggerLabel: string;
}

export function ChangeCategoriesPopover({
  libraryId,
  selectedCategories,
  open,
  onOpenChange,
  triggerLabel,
}: ChangeCategoriesPopoverProps) {
  const { libraries, customCategories, updateLibrary } = useDeckStore();
  const [query, setQuery] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);

  const selectedRef = React.useRef(selectedCategories);
  const queueRef = React.useRef<Promise<void>>(Promise.resolve());

  React.useEffect(() => {
    selectedRef.current = selectedCategories;
  }, [selectedCategories]);

  const suggestions = React.useMemo(
    () => collectCategorySuggestions(libraries, customCategories),
    [libraries, customCategories],
  );

  const normalizedQuery = query.trim().toLowerCase();
  const filteredSuggestions = normalizedQuery
    ? suggestions.filter((suggestion) =>
        suggestion.name.toLowerCase().includes(normalizedQuery),
      )
    : suggestions;

  function handleOpenChange(next: boolean) {
    if (!next) {
      setQuery("");
      setError(null);
    }
    onOpenChange(next);
  }

  function toggleCategory(name: string) {
    const key = name.trim().toLowerCase();
    if (!key) return;

    setError(null);
    const previous = selectedRef.current;
    const nextCategories = previous.some(
      (item) => item.trim().toLowerCase() === key,
    )
      ? previous.filter((item) => item.trim().toLowerCase() !== key)
      : [...previous, name];
    selectedRef.current = nextCategories;

    // Serialize PATCHes so rapid toggles each apply on top of the previous result.
    queueRef.current = queueRef.current.then(async () => {
      try {
        await updateLibrary(libraryId, { categories: nextCategories });
      } catch (caught) {
        selectedRef.current = previous;
        setError(
          caught instanceof Error && caught.message
            ? caught.message
            : "Failed to update categories",
        );
      }
    });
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
        className="w-[272px] rounded-card bg-surface border border-hairline-strong p-1.5 flex flex-col gap-1 shadow-none"
      >
        <PopoverTitle className="sr-only">Change categories</PopoverTitle>
        <div className="h-9 px-2.5 border-b border-hairline flex items-center gap-2 mb-0.5">
          <Search size={15} className="shrink-0 text-ink-secondary" />
          <input
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Find category…"
            aria-label="Find category"
            className="w-full bg-transparent text-[13px] text-ink placeholder:text-ink-secondary focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-0.5 max-h-[240px] overflow-y-auto">
          {filteredSuggestions.length === 0 ? (
            <p className="px-2.5 py-3 text-[13px] text-ink-secondary">
              {suggestions.length === 0
                ? "No categories yet"
                : "No categories found"}
            </p>
          ) : (
            filteredSuggestions.map((suggestion) => {
              const key = suggestion.name.trim().toLowerCase();
              const isSelected = selectedCategories.some(
                (item) => item.trim().toLowerCase() === key,
              );
              return (
                <button
                  key={suggestion.name}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => toggleCategory(suggestion.name)}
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
                      {suggestion.name}
                    </span>
                  </span>
                  <span className="shrink-0 text-[12px] text-ink-secondary tabular-nums">
                    {suggestion.count}
                  </span>
                </button>
              );
            })
          )}
        </div>

        {error ? (
          <p role="alert" className="px-2.5 py-1.5 text-[12px] text-destructive">
            {error}
          </p>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}
