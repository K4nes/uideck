"use client";

import {
  PRICING_TIER_LABELS,
  type LibraryWithCollections,
} from "@uideck/shared";
import Image from "next/image";
import { ArrowUpRight } from "reicon-react";
import { cn } from "@/shared/lib/cn";

export interface LibraryCardProps {
  library: LibraryWithCollections;
  onSelect: (libraryId: string) => void;
  eager?: boolean;
}

export function LibraryCard({
  library,
  onSelect,
  eager = false,
}: LibraryCardProps) {
  const isPending = library.enrichmentStatus === "pending";
  const screenshot = library.screenshotUrl;

  return (
    <article className="group flex flex-col gap-4">
      <div
        className={cn(
          "relative w-full aspect-[16/10] rounded-card overflow-hidden bg-tint border transition-colors group-hover:border-hairline-strong",
          isPending ? "border-hairline-strong" : "border-hairline",
        )}
      >
        <button
          type="button"
          onClick={() => onSelect(library.id)}
          aria-label={`Open details for ${library.name}`}
          className="relative block h-full w-full cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent"
        >
          {screenshot ? (
            <Image
              src={screenshot}
              alt={library.name}
              fill
              loading={eager ? "eager" : undefined}
              sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
              className={cn(
                "object-cover object-top",
                isPending && "opacity-75 animate-pulse",
              )}
            />
          ) : (
            <span className="flex h-full w-full items-center justify-center bg-surface px-4">
              <span
                className={cn(
                  "max-w-full truncate text-[14px] font-medium text-ink-secondary",
                  isPending && "opacity-75 animate-pulse",
                )}
              >
                {library.domain}
              </span>
            </span>
          )}
        </button>

        {!isPending ? (
          <a
            href={library.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(event) => event.stopPropagation()}
            className="absolute top-3 right-3 z-10 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100 transition-opacity duration-150 h-9 px-3 rounded-control bg-canvas border border-hairline-strong text-ink text-[14px] font-medium inline-flex items-center gap-1 no-underline"
          >
            <span>Open</span>
            <ArrowUpRight
              size={15}
              aria-hidden="true"
              className="text-accent"
            />
          </a>
        ) : null}
      </div>

      <div className="flex items-baseline justify-between gap-4 px-1">
        <h3 className="min-w-0 truncate text-[16px] font-semibold tracking-[-0.015em] text-ink">
          {library.name}
        </h3>
        {isPending ? (
          <span className="shrink-0 text-[14px] font-medium text-accent">
            Indexing…
          </span>
        ) : (
          <span className="shrink-0 text-[14px] text-ink-secondary">
            {PRICING_TIER_LABELS[library.pricing]}
          </span>
        )}
      </div>
    </article>
  );
}
