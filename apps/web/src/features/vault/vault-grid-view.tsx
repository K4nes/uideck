"use client";

import { Tabs, TabsList, TabsTab } from "@ui-sdk/react/tabs";
import type { PricingTier } from "@uideck/shared";
import * as React from "react";
import { Layers, Plug, Plus } from "reicon-react";
import { useDeckStore } from "./deck-store";
import { LibraryCard } from "./library-card";
import { NewCategoryPopover } from "./new-category-popover";
import { PricingFilterPopover } from "./pricing-filter-popover";
import {
  collectCategorySuggestions,
  filterLibraries,
  rankVisibleCategories,
} from "./vault-filters";

export function VaultGridView() {
  const {
    libraries,
    customCategories,
    createCategory,
    openDetailSheet,
    openAddUrlModal,
    setConnectExtensionOpen,
  } = useDeckStore();
  const [activeCategory, setActiveCategory] = React.useState("All");
  const [selectedPricing, setSelectedPricing] = React.useState<PricingTier[]>(
    [],
  );

  const allCategories = collectCategorySuggestions(libraries, customCategories);
  const categoryTabs = rankVisibleCategories(
    libraries,
    6,
    customCategories,
    activeCategory,
  );
  const visibleTabKeys = new Set(
    categoryTabs.map((tab) => tab.name.toLowerCase()),
  );
  const overflowCategories = allCategories.filter(
    (category) => !visibleTabKeys.has(category.name.toLowerCase()),
  );
  const effectiveCategory = categoryTabs.some(
    (tab) => tab.name === activeCategory,
  )
    ? activeCategory
    : "All";
  const filteredLibraries = filterLibraries(libraries, {
    category: effectiveCategory,
    pricing: selectedPricing,
  });

  function clearFilters() {
    setActiveCategory("All");
    setSelectedPricing([]);
  }

  return (
    <>
      <div className="max-w-[1440px] mx-auto px-6 lg:px-12 pt-4 pb-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-6 min-w-0">
          <Tabs
            value={effectiveCategory}
            onValueChange={(value) => setActiveCategory(value ?? "All")}
            className="min-w-0"
          >
            <TabsList
              aria-label="Categories"
              className="flex items-center gap-7 overflow-x-auto border-0 bg-transparent p-0"
            >
              {categoryTabs.map((tab) => (
                <TabsTab
                  key={tab.name}
                  value={tab.name}
                  className="group h-auto mb-0 bg-transparent border-0 p-0 inline-flex items-baseline gap-1.5 text-[14px] font-medium text-ink-secondary hover:text-ink data-selected:font-semibold data-selected:text-ink transition-colors cursor-pointer shrink-0"
                >
                  <span>{tab.name}</span>
                  <span className="tabular-nums text-[14px] text-ink-secondary group-data-selected:text-accent">
                    {tab.count}
                  </span>
                </TabsTab>
              ))}
            </TabsList>
          </Tabs>

          <NewCategoryPopover
            existingCategories={allCategories}
            overflowCategories={overflowCategories}
            activeCategory={effectiveCategory}
            onCreateCategory={createCategory}
            onSelectCategory={setActiveCategory}
          />
        </div>

        <PricingFilterPopover
          selectedPricing={selectedPricing}
          onSelectedPricingChange={setSelectedPricing}
        />
      </div>

      <div className="max-w-[1440px] mx-auto px-6 lg:px-12 pb-12">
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
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => openAddUrlModal(null)}
                className="h-10 px-4 rounded-control bg-accent text-accent-foreground text-[14px] font-medium inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity cursor-pointer"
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-9">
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
