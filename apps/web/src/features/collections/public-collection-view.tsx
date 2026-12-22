import type { PublicCollectionView } from "@uideck/shared";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Layers } from "reicon-react";
import { BrandMark } from "@/shared/ui/brand-mark";

export interface PublicCollectionViewProps {
  shelf: PublicCollectionView;
}

export function PublicCollectionView({ shelf }: PublicCollectionViewProps) {
  const { username, collection, libraries } = shelf;

  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-ink">
      <header className="h-20 w-full bg-canvas">
        <div className="mx-auto flex h-20 max-w-[1440px] items-center justify-between gap-3 px-4 sm:gap-4 sm:px-6 lg:px-12">
          <Link
            href="/"
            className="inline-flex shrink-0 items-center gap-2 text-[18px] font-bold tracking-[-0.025em] text-ink no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-control"
          >
            <BrandMark />
            UIDeck
          </Link>

          <span className="hidden truncate text-[14px] text-ink-secondary sm:inline">
            u/{username}/{collection.slug}
          </span>

          <Link
            href="/login"
            className="inline-flex h-9 shrink-0 items-center justify-center whitespace-nowrap rounded-control bg-accent-solid px-3 text-[14px] font-medium text-accent-foreground no-underline transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:px-4"
          >
            Save to UIDeck
          </Link>
        </div>
      </header>

      <main className="flex-1">
        <div className="mx-auto max-w-[1440px] px-4 pt-4 pb-8 sm:px-6 lg:px-12">
          <div className="flex items-baseline justify-between gap-4">
            <div className="flex min-w-0 items-baseline gap-2.5">
              <h1 className="truncate text-[18px] font-bold tracking-[-0.02em] text-ink">
                {collection.name}
              </h1>
              <span className="shrink-0 text-[14px] font-medium text-accent tabular-nums">
                {collection.itemCount}
              </span>
            </div>
            <span className="shrink-0 text-[14px] text-ink-secondary">
              @{username}
            </span>
          </div>
        </div>

        <div className="mx-auto max-w-[1440px] px-4 pb-16 sm:px-6 lg:px-12">
          {libraries.length === 0 ? (
            <div className="flex min-h-[52vh] flex-col items-center justify-center gap-5">
              <div className="flex size-14 items-center justify-center rounded-card border border-hairline bg-tint">
                <Layers
                  size={22}
                  aria-hidden="true"
                  className="text-ink-secondary"
                />
              </div>
              <p className="text-[16px] font-medium text-ink-secondary">
                No libraries in this collection yet
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-7 sm:grid-cols-2 sm:gap-9 lg:grid-cols-3">
              {libraries.map((library, index) => (
                <article key={library.id} className="group flex flex-col gap-4">
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-card border border-hairline bg-tint transition-colors group-hover:border-hairline-strong">
                    <a
                      href={library.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Open ${library.name} (${library.domain})`}
                      className="relative block h-full w-full focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent"
                    >
                      {library.screenshotUrl ? (
                        <Image
                          src={library.screenshotUrl}
                          alt={library.name}
                          fill
                          loading={index < 3 ? "eager" : undefined}
                          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                          className="object-cover object-top"
                        />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center bg-surface px-4">
                          <span className="max-w-full truncate text-[14px] font-medium text-ink-secondary">
                            {library.domain}
                          </span>
                        </span>
                      )}
                      <span
                        aria-hidden="true"
                        className="absolute top-3 right-3 z-10 inline-flex h-9 items-center gap-1 rounded-control border border-hairline-strong bg-canvas px-3 text-[14px] font-medium text-ink opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100 motion-reduce:transition-none"
                      >
                        <span>Open</span>
                        <ArrowUpRight size={15} className="text-accent" />
                      </span>
                    </a>
                  </div>

                  <div className="px-1">
                    <h2 className="truncate text-[16px] font-semibold tracking-[-0.015em] text-ink">
                      {library.name}
                    </h2>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
