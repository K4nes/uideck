import type { Metadata } from "next";
import { Suspense } from "react";
import { loadVaultInitialData } from "@/features/vault/vault-server";
import { VaultShell } from "@/features/vault/vault-shell";

export const metadata: Metadata = {
  title: "Vault · UIDeck",
};

function VaultShellFallback() {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-ink" aria-busy="true">
      <header className="flex h-20 w-full items-center justify-between bg-canvas px-4 sm:px-6 lg:px-12">
        <div className="flex min-w-0 items-center gap-3 min-[420px]:gap-5 sm:gap-8">
          <span className="shrink-0 text-[18px] font-bold tracking-[-0.025em] text-ink">
            <span className="sr-only min-[420px]:not-sr-only">UIDeck</span>
          </span>
          <nav
            className="flex shrink-0 items-center gap-3 min-[420px]:gap-4 sm:gap-6"
            aria-hidden="true"
          >
            <span className="py-2 whitespace-nowrap text-[14px] font-medium text-ink-secondary">
              Vault
            </span>
            <span className="py-2 whitespace-nowrap text-[14px] text-ink-secondary">
              Collections
            </span>
          </nav>
        </div>
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <div className="h-9 w-[60px] rounded-control bg-accent/40" />
          <div className="size-9 rounded-full border border-hairline bg-tint" />
        </div>
      </header>
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 pb-16 pt-2 sm:px-6 lg:px-12">
        <div className="mb-9 flex items-center justify-between gap-3 sm:gap-6 min-w-0">
          <div className="flex items-center gap-4 sm:gap-7">
            <div className="h-5 w-8 rounded-control bg-tint" />
            <div className="h-5 w-24 rounded-control bg-tint" />
            <div className="h-5 w-20 rounded-control bg-tint" />
          </div>
          <div className="size-8 shrink-0 rounded-control border border-hairline bg-tint" />
        </div>
        <div className="grid grid-cols-1 gap-7 sm:grid-cols-2 sm:gap-9 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="flex flex-col gap-4">
              <div className="aspect-[16/10] w-full rounded-card border border-hairline bg-tint" />
              <div className="flex items-center justify-between px-1">
                <div className="h-4 w-28 rounded-control bg-tint" />
                <div className="h-4 w-12 rounded-control bg-tint" />
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}

async function VaultLayoutContent({
  children,
}: {
  children: React.ReactNode;
}) {
  const initialData = await loadVaultInitialData();
  return <VaultShell initialData={initialData}>{children}</VaultShell>;
}

export default function VaultLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<VaultShellFallback />}>
      <VaultLayoutContent>{children}</VaultLayoutContent>
    </Suspense>
  );
}
