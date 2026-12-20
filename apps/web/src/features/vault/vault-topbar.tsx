"use client";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
  PopoverTitle,
} from "@ui-sdk/react/popover";
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import * as React from "react";
import {
  ChevronRight,
  Logout,
  Plug,
  Search,
} from "reicon-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { hasSupabasePublicEnv } from "@/lib/supabase/env";
import { BrandMark } from "@/shared/ui/brand-mark";
import { useDeckStore } from "./deck-store";

export function VaultTopbar() {
  const pathname = usePathname();
  const router = useRouter();
  const {
    profile,
    theme,
    setTheme,
    setSearchOpen,
    openAddUrlModal,
    setConnectExtensionOpen,
  } = useDeckStore();
  const [accountMenuOpen, setAccountMenuOpen] = React.useState(false);
  const [isSigningOut, setIsSigningOut] = React.useState(false);

  const isVaultActive = pathname === "/vault";
  const isCollectionsActive = pathname.startsWith("/vault/collections");
  const avatarInitial = (profile.displayName || profile.email || "U")
    .charAt(0)
    .toUpperCase();

  async function handleSignOut() {
    if (isSigningOut) return;
    setAccountMenuOpen(false);
    setIsSigningOut(true);
    try {
      if (hasSupabasePublicEnv()) {
        const supabase = createSupabaseBrowserClient();
        await supabase.auth.signOut().catch(() => undefined);
      }
      router.replace("/login");
      router.refresh();
    } finally {
      setIsSigningOut(false);
    }
  }

  function handleConnectExtension() {
    setAccountMenuOpen(false);
    setConnectExtensionOpen(true);
  }

  return (
    <header className="h-20 w-full px-6 lg:px-12 flex items-center justify-between bg-canvas">
      <div className="flex items-center gap-8">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-[18px] font-bold tracking-[-0.025em] text-ink no-underline"
        >
          <BrandMark />
          UIDeck
        </Link>
        <nav className="flex items-center gap-6">
          <Link
            href="/vault"
            aria-current={isVaultActive ? "page" : undefined}
            className={`text-[14px] no-underline transition-colors ${
              isVaultActive
                ? "font-semibold text-ink"
                : "font-normal text-ink-secondary hover:text-ink"
            }`}
          >
            Vault
          </Link>
          <Link
            href="/vault/collections"
            aria-current={isCollectionsActive ? "page" : undefined}
            className={`text-[14px] no-underline transition-colors ${
              isCollectionsActive
                ? "font-semibold text-ink"
                : "font-normal text-ink-secondary hover:text-ink"
            }`}
          >
            Collections
          </Link>
        </nav>
      </div>

      <button
        type="button"
        onClick={() => setSearchOpen(true)}
        className="w-[220px] sm:w-[320px] lg:w-[360px] h-10 px-4 rounded-input bg-tint border border-hairline flex items-center gap-2 text-[14px] text-ink-secondary hover:border-hairline-strong transition-colors cursor-pointer"
      >
        <Search size={18} aria-hidden="true" className="shrink-0" />
        <span>Search</span>
      </button>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => openAddUrlModal(null)}
          className="h-9 px-4 rounded-control bg-accent-solid text-accent-foreground text-[14px] font-medium inline-flex items-center justify-center hover:opacity-90 transition-opacity cursor-pointer"
        >
          Add
        </button>

        <Popover open={accountMenuOpen} onOpenChange={setAccountMenuOpen}>
          <PopoverTrigger
            aria-label="Account menu"
            className="size-9 p-0 rounded-full bg-tint border border-hairline-strong flex items-center justify-center text-[14px] font-semibold text-ink hover:bg-surface cursor-pointer"
          >
            {avatarInitial}
          </PopoverTrigger>
          <PopoverContent
            side="bottom"
            align="end"
            sideOffset={8}
            className="w-[248px] max-w-none rounded-dialog bg-surface border border-hairline-strong p-3 flex flex-col gap-3 shadow-none"
          >
            <PopoverTitle className="px-2 py-1 flex flex-col gap-0.5 font-normal min-w-0">
              <span className="truncate text-[14px] font-semibold text-ink">
                {profile.displayName}
              </span>
              <span className="truncate text-[13px] font-normal text-ink-secondary">
                {profile.email}
              </span>
            </PopoverTitle>

            <SegmentedControl
              aria-label="Theme"
              value={theme}
              onValueChange={(next) => {
                if (next === "dark" || next === "light") {
                  setTheme(next);
                }
              }}
              className="grid grid-cols-2 gap-1 p-1 rounded-input bg-tint border border-hairline"
            >
              <SegmentedControlIndicator className="pointer-events-none absolute top-[var(--segmented-control-indicator-top)] left-[var(--segmented-control-indicator-left)] w-[var(--segmented-control-indicator-width)] h-[var(--segmented-control-indicator-height)] rounded-control bg-canvas border border-hairline-strong transition-[top,left,width,height] duration-200 [&[data-activation-direction=none]]:transition-none" />
              <SegmentedControlItem
                value="dark"
                className="h-8 px-0 rounded-control bg-transparent text-[13px] font-medium text-ink-secondary data-checked:font-semibold data-checked:text-ink cursor-pointer"
              >
                Dark
              </SegmentedControlItem>
              <SegmentedControlItem
                value="light"
                className="h-8 px-0 rounded-control bg-transparent text-[13px] font-medium text-ink-secondary data-checked:font-semibold data-checked:text-ink cursor-pointer"
              >
                Light
              </SegmentedControlItem>
            </SegmentedControl>

            <div className="flex flex-col gap-1">
              <button
                type="button"
                onClick={handleConnectExtension}
                className="h-9 px-2.5 rounded-control hover:bg-tint flex items-center justify-between text-[14px] font-medium text-ink cursor-pointer transition-colors"
              >
                <span className="flex items-center gap-2.5">
                  <Plug
                    size={16}
                    aria-hidden="true"
                    className="text-accent"
                  />
                  <span>Connect Extension</span>
                </span>
                <ChevronRight
                  size={16}
                  aria-hidden="true"
                  className="text-ink-secondary"
                />
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                disabled={isSigningOut}
                className="h-9 px-2.5 rounded-control hover:bg-tint flex items-center gap-2 text-[14px] text-ink-secondary hover:text-ink cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-default"
              >
                <Logout size={16} aria-hidden="true" />
                <span>Sign out</span>
              </button>
            </div>
          </PopoverContent>
        </Popover>
      </div>
    </header>
  );
}
