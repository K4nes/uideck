import Link from "next/link";
import { Layers } from "reicon-react";

export default function PublicShelfNotFound() {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-ink">
      <header className="h-20 w-full bg-canvas">
        <div className="mx-auto flex h-20 max-w-[1440px] items-center justify-between px-6 lg:px-12">
          <Link
            href="/"
            className="text-[18px] font-bold tracking-[-0.025em] text-ink no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-control"
          >
            UIDeck
          </Link>
        </div>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center gap-5 px-6 pb-20">
        <div className="flex size-14 items-center justify-center rounded-card border border-hairline bg-tint">
          <Layers
            size={22}
            aria-hidden="true"
            className="text-ink-secondary"
          />
        </div>
        <h1 className="text-[18px] font-bold tracking-[-0.02em] text-ink">
          Collection not found
        </h1>
        <Link
          href="/"
          className="inline-flex h-10 items-center justify-center rounded-control bg-accent-solid px-5 text-[14px] font-medium text-accent-foreground no-underline transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          Back to UIDeck
        </Link>
      </main>
    </div>
  );
}
