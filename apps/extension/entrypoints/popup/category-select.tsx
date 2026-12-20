import React from "react";
import { Check, ChevronDown, Search, X } from "reicon-react";
import type { ExtensionCategory } from "../../lib/api";

export interface CategorySelectProps {
  categories: ExtensionCategory[];
  selected: string[];
  onChange: (next: string[]) => void;
  id?: string;
}

function formatSelectionLabel(selected: string[]): string {
  if (selected.length === 0) return "None";
  if (selected.length <= 2) return selected.join(", ");
  return `${selected.length} selected`;
}

export function CategorySelect({
  categories,
  selected,
  onChange,
  id,
}: CategorySelectProps) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const searchInputRef = React.useRef<HTMLInputElement>(null);
  const panelId = React.useId();
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");

  React.useEffect(() => {
    if (!open) {
      setQuery("");
      return;
    }
    searchInputRef.current?.focus();

    function handlePointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node | null)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown, true);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [open]);

  const trimmedQuery = query.trim().toLowerCase();
  const filtered = trimmedQuery
    ? categories.filter((c) => c.name.toLowerCase().includes(trimmedQuery))
    : categories;

  function toggleCategory(name: string) {
    onChange(
      selected.includes(name)
        ? selected.filter((item) => item !== name)
        : [...selected, name],
    );
  }

  return (
    <div ref={rootRef} className="relative flex flex-col gap-1">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-[12px] font-medium text-ink-secondary">
          Categories
        </label>
        {selected.length > 0 ? (
          <button
            type="button"
            onClick={() => onChange([])}
            className="cursor-pointer text-[11.5px] font-medium text-ink-secondary transition-colors hover:text-ink"
          >
            Clear
          </button>
        ) : null}
      </div>

      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((prev) => !prev)}
        className={`flex h-[38px] w-full cursor-pointer items-center justify-between gap-2 rounded-[10px] border bg-tint pl-3 pr-2.5 text-left text-[13px] transition-colors focus:border-accent focus:outline-none ${
          open ? "border-accent" : "border-hairline"
        }`}
      >
        <span
          className={`truncate ${
            selected.length === 0
              ? "font-normal text-ink-secondary"
              : "font-medium text-ink"
          }`}
        >
          {formatSelectionLabel(selected)}
        </span>
        <ChevronDown
          size={14}
          aria-hidden="true"
          className={`shrink-0 text-ink-secondary transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open ? (
        <div
          id={panelId}
          className="absolute inset-x-0 top-[calc(100%+5px)] z-20 flex max-h-[148px] flex-col overflow-hidden rounded-[11px] border border-hairline-strong bg-surface shadow-[0_16px_36px_rgba(0,0,0,0.56)]"
        >
          <div className="flex h-9 shrink-0 items-center gap-2 border-b border-hairline px-2.5">
            <Search
              size={13}
              aria-hidden="true"
              className="shrink-0 text-ink-secondary"
            />
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search categories…"
              aria-label="Search categories"
              autoComplete="off"
              className="min-w-0 flex-1 bg-transparent text-[12.5px] text-ink placeholder:text-ink-secondary focus:outline-none"
            />
            {query ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setQuery("");
                  searchInputRef.current?.focus();
                }}
                className="inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded text-ink-secondary hover:text-ink"
              >
                <X size={12} aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <div className="flex flex-col gap-0.5 overflow-y-auto overscroll-contain p-1">
            {filtered.length === 0 ? (
              <div className="flex h-8 items-center px-2.5 text-[12.5px] text-ink-secondary">
                No matching category
              </div>
            ) : (
              filtered.map((category) => {
                const checked = selected.includes(category.name);
                return (
                  <button
                    key={category.id}
                    type="button"
                    aria-pressed={checked}
                    onClick={() => toggleCategory(category.name)}
                    className="flex h-8 w-full shrink-0 cursor-pointer items-center gap-2 rounded-[7px] px-2 text-left text-[13px] text-ink transition-colors hover:bg-tint focus:bg-tint focus:outline-none"
                  >
                    <span
                      aria-hidden="true"
                      className={`inline-flex size-[15px] shrink-0 items-center justify-center rounded-[4px] border transition-colors ${
                        checked
                          ? "border-accent-solid bg-accent-solid text-accent-foreground"
                          : "border-hairline-strong bg-canvas"
                      }`}
                    >
                      {checked ? <Check size={10} strokeWidth={3} /> : null}
                    </span>
                    <span className="truncate">{category.name}</span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
