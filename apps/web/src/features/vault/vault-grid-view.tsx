"use client";

import { Tabs, TabsList, TabsTab } from "@ui-sdk/react/tabs";
import { VAULT_VISIBLE_CATEGORY_LIMIT } from "@uideck/shared";
import * as React from "react";

import { Layers, Plug, Plus } from "reicon-react";
import { cn } from "@/shared/lib/cn";
import { useDeckStore } from "./deck-store";
import { LibraryCard } from "./library-card";
import { NewCategoryPopover } from "./new-category-popover";
import {
  collectCategorySuggestions,
  filterLibraries,
  rankVisibleCategories,
} from "./vault-filters";

export function VaultGridView() {
  const {
    libraries,
    customCategories,
    categoryRecords,
    createCategory,
    renameCategory,
    deleteCategory,
    openDetailSheet,
    openAddUrlModal,
    setConnectExtensionOpen,
  } = useDeckStore();
  const [activeCategory, setActiveCategory] = React.useState("All");
  const tabsListRef = React.useRef<HTMLDivElement | null>(null);
  const tabRefs = React.useRef(new Map<string, HTMLButtonElement>());
  const arrivalToken = React.useRef(0);
  const [canScrollRight, setCanScrollRight] = React.useState(false);
  const [pinnedCategories, setPinnedCategories] = React.useState<string[]>([]);
  const [arrivingCategory, setArrivingCategory] = React.useState<{
    name: string;
    token: number;
  } | null>(null);
  const [categoryAnnouncement, setCategoryAnnouncement] = React.useState("");

  const updateScrollFade = React.useCallback(() => {
    const el = tabsListRef.current;
    if (!el) {
      setCanScrollRight(false);
      return;
    }
    setCanScrollRight(el.scrollWidth - el.clientWidth - el.scrollLeft > 2);
  }, []);

  const allCategories = collectCategorySuggestions(libraries, customCategories);
  const recordByKey = new Map(
    categoryRecords.map((record) => [record.name.toLowerCase(), record]),
  );
  const manageableCategories = allCategories.map((category) => ({
    ...category,
    id: recordByKey.get(category.name.toLowerCase())?.id ?? null,
  }));
  const rankedTabs = rankVisibleCategories(
    libraries,
    VAULT_VISIBLE_CATEGORY_LIMIT,
    customCategories,
    activeCategory,
  );
  const visibleKeys = new Set(rankedTabs.map((tab) => tab.name.toLowerCase()));
  const countByKey = new Map(
    allCategories.map((category) => [category.name.toLowerCase(), category.count]),
  );
  const pinnedTabs: typeof rankedTabs = [];
  for (const name of pinnedCategories) {
    const key = name.toLowerCase();
    if (visibleKeys.has(key)) continue;
    visibleKeys.add(key);
    pinnedTabs.push({ name, count: countByKey.get(key) ?? 0 });
  }
  const categoryTabs = [...rankedTabs, ...pinnedTabs];
  const effectiveCategory = categoryTabs.some(
    (tab) => tab.name === activeCategory,
  )
    ? activeCategory
    : "All";
  const categoryCount = categoryTabs.length;

  React.useEffect(() => {
    updateScrollFade();
    const el = tabsListRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(updateScrollFade);
    observer.observe(el);
    return () => observer.disconnect();
  }, [categoryCount, effectiveCategory, updateScrollFade]);

  React.useEffect(() => {
    if (!arrivingCategory) return;
    const timer = window.setTimeout(() => setArrivingCategory(null), 1500);
    return () => window.clearTimeout(timer);
  }, [arrivingCategory]);

  React.useEffect(() => {
    if (!arrivingCategory) return;
    const list = tabsListRef.current;
    const tab = tabRefs.current.get(arrivingCategory.name.toLowerCase());
    if (!list || !tab) return;
    if (list.scrollWidth <= list.clientWidth) return;
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    tab.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      inline: "nearest",
      block: "nearest",
    });
  }, [arrivingCategory]);

  const filteredLibraries = filterLibraries(libraries, {
    category: effectiveCategory,
  });

  function clearFilters() {
    setActiveCategory("All");
  }

  function handleCategoryCreated(name: string) {
    setPinnedCategories((previous) =>
      previous.some((item) => item.toLowerCase() === name.toLowerCase())
        ? previous
        : [...previous, name],
    );
    arrivalToken.current += 1;
    setArrivingCategory({ name, token: arrivalToken.current });
    setCategoryAnnouncement(`Added category "${name}"`);
  }

  function handleCategoryRenamed(previousName: string, nextName: string) {
    const previousKey = previousName.toLowerCase();
    setPinnedCategories((previous) =>
      previous.map((item) =>
        item.toLowerCase() === previousKey ? nextName : item,
      ),
    );
    setArrivingCategory((previous) =>
      previous && previous.name.toLowerCase() === previousKey
        ? { ...previous, name: nextName }
        : previous,
    );
    setCategoryAnnouncement((previous) =>
      previous === `Added category "${previousName}"` ? "" : previous,
    );
  }

  function handleCategoryDeleted(name: string) {
    const key = name.toLowerCase();
    setPinnedCategories((previous) =>
      previous.filter((item) => item.toLowerCase() !== key),
    );
    setArrivingCategory((previous) =>
      previous && previous.name.toLowerCase() === key ? null : previous,
    );
    setCategoryAnnouncement((previous) =>
      previous === `Added category "${name}"` ? "" : previous,
    );
  }

  return (
    <>
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12 pt-4 pb-8 flex items-center gap-3 sm:gap-6 min-w-0">
        <div className="relative min-w-0 overflow-hidden py-2 -my-2 px-2 -mx-2">
          <Tabs
            value={effectiveCategory}
            onValueChange={(value) => setActiveCategory(value ?? "All")}
            className="min-w-0"
          >
            <TabsList
              ref={tabsListRef}
              onScroll={updateScrollFade}
              aria-label="Categories"
              className="flex items-center gap-4 sm:gap-7 overflow-x-auto whitespace-nowrap border-0 bg-transparent py-2 -my-2 px-2 -mx-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {categoryTabs.map((tab) => {
                const isArriving =
                  arrivingCategory !== null &&
                  arrivingCategory.name.toLowerCase() === tab.name.toLowerCase();
                return (
                  <TabsTab
                    key={tab.name}
                    value={tab.name}
                    ref={(node) => {
                      const key = tab.name.toLowerCase();
                      if (node) tabRefs.current.set(key, node);
                      else tabRefs.current.delete(key);
                    }}
                    data-arriving={isArriving ? "" : undefined}
                    className={cn(
                      "group h-auto mb-0 bg-transparent border-0 p-0 inline-flex items-baseline gap-1.5 text-[14px] font-medium text-ink-secondary hover:text-ink data-selected:font-semibold data-selected:text-ink transition-colors cursor-pointer shrink-0",
                      isArriving && "vault-tab-arriving",
                    )}
                  >
                    <span>{tab.name}</span>
                    <span className="tabular-nums text-[14px] text-ink-secondary group-data-selected:text-accent">
                      {tab.count}
                    </span>
                  </TabsTab>
                );
              })}
            </TabsList>
          </Tabs>
          {canScrollRight ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 w-12 bg-[linear-gradient(to_left,var(--color-canvas)_15%,transparent)]"
            />
          ) : null}
          <div role="status" aria-live="polite" className="sr-only">
            {categoryAnnouncement}
          </div>
        </div>

        <NewCategoryPopover
          existingCategories={manageableCategories}
          activeCategory={effectiveCategory}
          onCreateCategory={createCategory}
          onRenameCategory={renameCategory}
          onDeleteCategory={deleteCategory}
          onSelectCategory={setActiveCategory}
          onCategoryCreated={handleCategoryCreated}
          onCategoryRenamed={handleCategoryRenamed}
          onCategoryDeleted={handleCategoryDeleted}
        />
      </div>

      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12 pb-12">
        {libraries.length === 0 ? (
          <div className="min-h-[60vh] flex flex-col items-center justify-center gap-6 pb-16">
            <div className="size-14 rounded-card bg-tint border border-hairline flex items-center justify-center">
              <Layers
                size={22}
                aria-hidden="true"
                className="text-ink-secondary"
              />
            </div>
            <p className="text-[16px] font-medium text-ink-secondary">
              No libraries yet
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => openAddUrlModal(null)}
                className="h-10 px-4 rounded-control bg-accent-solid text-accent-foreground text-[14px] font-medium inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity cursor-pointer"
              >
                <Plus size={16} aria-hidden="true" />
                <span>Add URL</span>
              </button>
              <button
                type="button"
                onClick={() => setConnectExtensionOpen(true)}
                className="h-10 px-4 rounded-control bg-tint border border-hairline-strong text-ink text-[14px] font-medium inline-flex items-center gap-1.5 hover:bg-surface transition-colors cursor-pointer"
              >
                <Plug size={16} aria-hidden="true" />
                <span>Connect Extension</span>
              </button>
            </div>
          </div>
        ) : filteredLibraries.length === 0 ? (
          <div className="min-h-[40vh] flex flex-col items-center justify-center gap-5 pb-16">
            <p className="text-[16px] font-medium text-ink-secondary">
              No matching libraries
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="h-10 px-4 rounded-control bg-tint border border-hairline-strong text-ink text-[14px] font-medium hover:bg-surface transition-colors cursor-pointer"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7 sm:gap-9">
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
    </>
  );
}
