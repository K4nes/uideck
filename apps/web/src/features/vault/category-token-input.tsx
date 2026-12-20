"use client";

import { Popover, PopoverContent } from "@ui-sdk/react/popover";
import * as React from "react";
import { X } from "reicon-react";
import { cn } from "@/shared/lib/cn";

export interface CategoryTokenInputProps {
  value: string[];
  onChange: (next: string[]) => void;
  suggestions: Array<{ name: string; count: number }>;
  inputId?: string;
}

function HighlightMatch({ text, query }: { text: string; query: string }) {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return <>{text}</>;
  const index = text.toLowerCase().indexOf(trimmed);
  if (index === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, index)}
      <span className="font-semibold text-accent">
        {text.slice(index, index + trimmed.length)}
      </span>
      {text.slice(index + trimmed.length)}
    </>
  );
}

export function CategoryTokenInput({
  value,
  onChange,
  suggestions,
  inputId,
}: CategoryTokenInputProps) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [anchorEl, setAnchorEl] = React.useState<HTMLDivElement | null>(null);
  const [query, setQuery] = React.useState("");
  const [isFocused, setIsFocused] = React.useState(false);
  const [isDismissed, setIsDismissed] = React.useState(false);
  const [highlightedIndex, setHighlightedIndex] = React.useState(0);

  const normalizedQuery = query.trim().toLowerCase();
  const selectedLower = new Set(value.map((tag) => tag.toLowerCase()));

  const matchingSuggestions = suggestions.filter((suggestion) => {
    const lower = suggestion.name.toLowerCase();
    if (selectedLower.has(lower)) return false;
    if (!normalizedQuery) return true;
    return lower.includes(normalizedQuery);
  });

  const activeIndex =
    matchingSuggestions.length === 0
      ? -1
      : Math.min(highlightedIndex, matchingSuggestions.length - 1);
  const isPanelOpen =
    isFocused &&
    !isDismissed &&
    anchorEl !== null &&
    (matchingSuggestions.length > 0 ||
      normalizedQuery.length > 0 ||
      suggestions.length === 0);

  function addCategory(raw: string) {
    const trimmed = raw.trim();
    if (!trimmed) return;
    const lower = trimmed.toLowerCase();
    if (!value.some((tag) => tag.toLowerCase() === lower)) {
      onChange([...value, trimmed]);
    }
    setQuery("");
    setHighlightedIndex(0);
    setIsDismissed(false);
  }

  function removeCategory(tag: string) {
    onChange(value.filter((item) => item !== tag));
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Backspace" && query.length === 0 && value.length > 0) {
      event.preventDefault();
      removeCategory(value[value.length - 1]!);
      return;
    }

    if (event.key === "ArrowDown") {
      if (matchingSuggestions.length === 0) return;
      event.preventDefault();
      if (isDismissed) {
        setIsDismissed(false);
        setHighlightedIndex(0);
        return;
      }
      setHighlightedIndex((activeIndex + 1) % matchingSuggestions.length);
      return;
    }

    if (event.key === "ArrowUp") {
      if (matchingSuggestions.length === 0) return;
      event.preventDefault();
      if (isDismissed) {
        setIsDismissed(false);
        setHighlightedIndex(0);
        return;
      }
      setHighlightedIndex(
        (activeIndex - 1 + matchingSuggestions.length) %
          matchingSuggestions.length,
      );
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      if (!isDismissed && activeIndex >= 0) {
        const suggestion = matchingSuggestions[activeIndex];
        if (suggestion) addCategory(suggestion.name);
      }
      return;
    }
  }

  function handleKeyDownCapture(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape" && isPanelOpen) {
      event.preventDefault();
      event.stopPropagation();
      setIsDismissed(true);
    }
  }

  return (
    <div
      ref={rootRef}
      className="relative"
      onBlur={(event) => {
        if (!rootRef.current?.contains(event.relatedTarget as Node | null)) {
          setIsFocused(false);
        }
      }}
    >
      <div
        ref={setAnchorEl}
        onClick={(event) => {
          if ((event.target as HTMLElement).closest("button")) return;
          inputRef.current?.focus();
          setIsFocused(true);
          setIsDismissed(false);
        }}
        className="min-h-[42px] px-2.5 py-1.5 rounded-input bg-tint border border-hairline-strong focus-within:border-accent flex items-center flex-wrap gap-1.5 cursor-text"
      >
        {value.map((tag) => (
          <span
            key={tag}
            className="h-[26px] pl-2.5 pr-2 rounded-[6px] bg-canvas border border-hairline-strong inline-flex items-center gap-1.5 text-[13px] font-medium text-ink"
          >
            {tag}
            <button
              type="button"
              aria-label={`Remove ${tag}`}
              onClick={() => removeCategory(tag)}
              className="inline-flex items-center justify-center text-ink-secondary hover:text-ink cursor-pointer"
            >
              <X size={12} />
            </button>
          </span>
        ))}
        <input
          ref={inputRef}
          id={inputId}
          type="text"
          autoComplete="off"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setHighlightedIndex(0);
            setIsDismissed(false);
          }}
          onFocus={() => {
            setIsFocused(true);
            setIsDismissed(false);
          }}
          onKeyDown={handleKeyDown}
          onKeyDownCapture={handleKeyDownCapture}
          placeholder={value.length === 0 ? "Select category…" : ""}
          aria-label="Categories"
          className="flex-1 min-w-[100px] bg-transparent border-0 p-0 text-[14px] text-ink placeholder:text-ink-secondary focus:outline-none"
        />
      </div>

      <Popover
        open={isPanelOpen}
        modal={false}
        onOpenChange={(nextOpen, details) => {
          if (!nextOpen) {
            const target = details.event?.target as Node | null;
            if (
              details.reason === "outside-press" &&
              target &&
              rootRef.current?.contains(target)
            ) {
              details.cancel();
              return;
            }
            setIsDismissed(true);
          }
        }}
      >
        <PopoverContent
          anchor={anchorEl}
          side="bottom"
          align="start"
          sideOffset={6}
          collisionPadding={16}
          initialFocus="none"
          finalFocus="none"
          aria-label="Available categories"
          className="w-(--anchor-width) max-w-none max-h-[min(220px,var(--available-height))] overflow-y-auto overscroll-contain rounded-card bg-surface border border-hairline-strong p-1.5 flex flex-col gap-0.5 shadow-[0_16px_40px_rgba(0,0,0,0.48)]"
        >
          {matchingSuggestions.length === 0 ? (
            <div className="h-9 px-2.5 flex items-center text-[13px] text-ink-secondary">
              {suggestions.length === 0
                ? "No categories yet"
                : "No matching category"}
            </div>
          ) : (
            matchingSuggestions.map((suggestion, index) => {
              const isActive = index === activeIndex;
              return (
                <button
                  key={suggestion.name}
                  type="button"
                  tabIndex={-1}
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseEnter={() => setHighlightedIndex(index)}
                  onClick={() => addCategory(suggestion.name)}
                  className={cn(
                    "h-9 w-full shrink-0 px-2.5 rounded-control flex items-center justify-between gap-3 text-left text-[14px] text-ink cursor-pointer transition-colors",
                    isActive && "bg-tint",
                  )}
                >
                  <span className="truncate">
                    <HighlightMatch text={suggestion.name} query={query} />
                  </span>
                  <span
                    className={cn(
                      "shrink-0 text-[12px] tabular-nums",
                      isActive ? "text-ink" : "text-ink-secondary",
                    )}
                  >
                    {suggestion.count}
                  </span>
                </button>
              );
            })
          )}
        </PopoverContent>
      </Popover>
    </div>
  );
}
