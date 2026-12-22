"use client";

import Image from "next/image";
import Link from "next/link";
import { Globe, Plus } from "reicon-react";
import { useDeckStore } from "@/features/vault/deck-store";
import { getCollectionSummaries } from "@/features/vault/vault-filters";

function PreviewTile({
  src,
  sizes,
}: {
  src: string | undefined;
  sizes: string;
}) {
  return (
    <div className="relative overflow-hidden bg-surface">
      {src ? (
        <Image
          src={src}
          alt=""
          fill
          sizes={sizes}
          className="object-cover object-top"
        />
      ) : null}
    </div>
  );
}

export function CollectionsShelfView() {
  const { collections, libraries, setNewCollectionOpen } = useDeckStore();
  const summaries = getCollectionSummaries(collections, libraries);

  return (
    <div className="mx-auto max-w-[1440px]">
      <div className="flex items-center justify-between px-4 pt-4 pb-8 sm:px-6 lg:px-12">
        <div className="flex items-baseline gap-2">
          <h1 className="text-[18px] font-bold tracking-[-0.02em] text-ink">
            Collections
          </h1>
          <span className="text-[14px] font-medium text-accent tabular-nums">
            {collections.length}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-7 px-4 pb-12 sm:grid-cols-2 sm:gap-9 lg:grid-cols-3 lg:px-12">
        {summaries.map((summary) => (
          <Link
            key={summary.collection.id}
            href={`/vault/collections/${summary.collection.slug}`}
            className="group flex flex-col gap-4 no-underline"
          >
            <div className="grid aspect-[16/10] w-full grid-cols-[1.45fr_1fr] gap-1 overflow-hidden rounded-card border border-hairline bg-tint transition-colors group-hover:border-hairline-strong">
              <PreviewTile
                src={summary.previewScreenshots[0]}
                sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
              />
              <div className="grid grid-rows-2 gap-1">
                <PreviewTile
                  src={summary.previewScreenshots[1]}
                  sizes="(min-width: 1024px) 23vw, (min-width: 640px) 35vw, 70vw"
                />
                <PreviewTile
                  src={summary.previewScreenshots[2]}
                  sizes="(min-width: 1024px) 23vw, (min-width: 640px) 35vw, 70vw"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 px-1">
              <span className="truncate text-[16px] font-semibold tracking-[-0.015em] text-ink">
                {summary.collection.name}
              </span>
              <span className="inline-flex shrink-0 items-center gap-1.5">
                {summary.collection.isPublic ? (
                  <Globe size={15} className="text-accent" />
                ) : null}
                <span className="text-[14px] text-ink-secondary tabular-nums">
                  {summary.itemCount}
                </span>
              </span>
            </div>
          </Link>
        ))}

        <button
          type="button"
          onClick={() => setNewCollectionOpen(true)}
          className="group flex cursor-pointer flex-col gap-4 text-left"
        >
          <div className="flex aspect-[16/10] w-full flex-col items-center justify-center gap-2 rounded-card border border-dashed border-hairline-strong bg-tint transition-colors group-hover:bg-surface">
            <Plus
              size={18}
              className="text-ink-secondary transition-colors group-hover:text-ink"
            />
            <span className="text-[14px] font-medium text-ink-secondary transition-colors group-hover:text-ink">
              New Collection
            </span>
          </div>
          <div className="h-5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
