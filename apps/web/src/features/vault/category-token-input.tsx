"use client";

import * as React from "react";
import { X } from "reicon-react";
import { cn } from "@/shared/lib/cn";

export interface CategoryTokenInputProps {
  value: string[];
  onChange: (next: string[]) => void;
  suggestions: Array<{ name: string; count: number }>;
  inputId?: string;
}

type SuggestionRow =
  | { kind: "suggestion"; name: string; count: number }
  | { kind: "custom"; name: string };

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

  const exactUnselectedMatch = matchingSuggestions.some(
    (suggestion) => suggestion.name.toLowerCase() === normalizedQuery,
  );
  const customName = query.trim();
  const showCustomRow =
    normalizedQuery.length > 0 &&
    !selectedLower.has(normalizedQuery) &&
    !exactUnselectedMatch;

  const rows: SuggestionRow[] = [
    ...matchingSuggestions.map(
      (suggestion): SuggestionRow => ({
        kind: "suggestion",
        name: suggestion.name,
        count: suggestion.count,
      }),
    ),
    ...(showCustomRow
      ? ([{ kind: "custom", name: customName }] as SuggestionRow[])
      : []),
  ];

  const activeIndex =
    rows.length === 0 ? -1 : Math.min(highlightedIndex, rows.length - 1);
  const isPanelOpen = isFocused && !isDismissed && rows.length > 0;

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
      if (rows.length === 0) return;
      event.preventDefault();
      if (isDismissed) {
        setIsDismissed(false);
        setHighlightedIndex(0);
        return;
      }
      setHighlightedIndex((activeIndex + 1) % rows.length);
      return;
    }

    if (event.key === "ArrowUp") {
      if (rows.length === 0) return;
      event.preventDefault();
      if (isDismissed) {
        setIsDismissed(false);
        setHighlightedIndex(0);
        return;
      }
      setHighlightedIndex((activeIndex - 1 + rows.length) % rows.length);
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      if (!isDismissed && activeIndex >= 0) {
        const row = rows[activeIndex];
        if (row) addCategory(row.name);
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
        onClick={(event) => {
          if ((event.target as HTMLElement).closest("button")) return;
          inputRef.current?.focus();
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
          placeholder={value.length === 0 ? "Add category…" : ""}
          aria-label="Add category"
          className="flex-1 min-w-[100px] bg-transparent border-0 p-0 text-[14px] text-ink placeholder:text-ink-secondary focus:outline-none"
        />
      </div>

      {isPanelOpen ? (
        <div
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-20 rounded-card bg-surface border border-hairline-strong p-1.5 flex flex-col gap-0.5 shadow-[0_16px_40px_rgba(0,0,0,0.48)]"
        >
          {rows.map((row, index) => {
            const isActive = index === activeIndex;
            return (
              <button
                key={`${row.kind}-${row.name}`}
                type="button"
                tabIndex={-1}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => setHighlightedIndex(index)}
                onClick={() => addCategory(row.name)}
                className={cn(
                  "h-9 w-full px-2.5 rounded-control flex items-center justify-between gap-3 text-left text-[14px] text-ink cursor-pointer",
                  isActive && "bg-tint",
                )}
              >
                <span className="truncate">
                  {row.kind === "custom" ? (
                    <>
                      Add “
                      <span className="font-semibold text-accent">
                        {row.name}
                      </span>
                      ”
                    </>
                  ) : (
                    <HighlightMatch text={row.name} query={query} />
                  )}
                </span>
                {row.kind === "custom" || isActive ? (
                  <span className="shrink-0 text-[11px] text-ink-secondary">
                    Enter ↵
                  </span>
                ) : (
                  <span className="shrink-0 text-[12px] text-ink-secondary tabular-nums">
                    {row.kind === "suggestion" ? row.count : ""}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
