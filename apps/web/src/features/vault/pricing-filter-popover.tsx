"use client";

import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@ui-sdk/react/popover";
import { Switch, SwitchThumb } from "@ui-sdk/react/switch";
import {
  PRICING_TIERS,
  PRICING_TIER_LABELS,
  type PricingTier,
} from "@uideck/shared";
import { Filter } from "reicon-react";

export interface PricingFilterPopoverProps {
  selectedPricing: PricingTier[];
  onSelectedPricingChange: (next: PricingTier[]) => void;
}

export function PricingFilterPopover({
  selectedPricing,
  onSelectedPricingChange,
}: PricingFilterPopoverProps) {
  function toggleTier(tier: PricingTier) {
    if (selectedPricing.includes(tier)) {
      onSelectedPricingChange(selectedPricing.filter((item) => item !== tier));
    } else {
      onSelectedPricingChange([...selectedPricing, tier]);
    }
  }

  return (
    <Popover>
      <PopoverTrigger className="h-9 pl-3 pr-4 rounded-control bg-tint border border-hairline-strong inline-flex items-center gap-2 text-[14px] font-medium text-ink hover:bg-surface cursor-pointer transition-colors">
        <Filter
          size={16}
          aria-hidden="true"
          className="text-ink-secondary"
        />
        <span>Filter</span>
        {selectedPricing.length > 0 ? (
          <span className="tabular-nums text-accent">
            {selectedPricing.length}
          </span>
        ) : null}
      </PopoverTrigger>
      <PopoverContent
        side="bottom"
        align="end"
        sideOffset={8}
        className="w-[280px] max-w-none rounded-dialog bg-surface border border-hairline-strong p-5 flex flex-col gap-6 shadow-none"
      >
        <PopoverTitle className="text-[14px] font-semibold text-ink">
          Pricing
        </PopoverTitle>

        <div className="flex flex-col gap-3">
          {PRICING_TIERS.map((tier) => {
            const checked = selectedPricing.includes(tier);
            return (
              <label
                key={tier}
                className="flex items-center justify-between gap-3 cursor-pointer"
              >
                <span className="text-[14px] text-ink">
                  {PRICING_TIER_LABELS[tier]}
                </span>
                <Switch
                  checked={checked}
                  onCheckedChange={() => toggleTier(tier)}
                  className="w-9 h-5 mt-0 p-0.5 rounded-full bg-tint border border-hairline-strong data-checked:bg-accent data-checked:border-accent transition-colors relative inline-flex items-center cursor-pointer"
                >
                  <SwitchThumb className="size-4 ms-0 rounded-full bg-ink transition-transform data-checked:translate-x-4" />
                </Switch>
              </label>
            );
          })}
        </div>

        <PopoverClose className="w-full h-11 rounded-input bg-accent border-0 text-accent-foreground text-[16px] font-medium hover:bg-accent hover:opacity-90 cursor-pointer transition-opacity">
          Done
        </PopoverClose>
      </PopoverContent>
    </Popover>
  );
}
