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
      <header className="flex h-20 w-full items-center justify-between bg-canvas px-6 lg:px-12">
        <div className="flex items-center gap-8">
          <span className="text-[18px] font-bold tracking-[-0.025em] text-ink">
            UIDeck
          </span>
          <nav className="flex items-center gap-6" aria-hidden="true">
            <span className="text-[14px] font-medium text-ink-secondary">
              Vault
            </span>
            <span className="text-[14px] text-ink-secondary">Collections</span>
          </nav>
        </div>
        <div className="h-10 w-[220px] rounded-input border border-hairline bg-tint sm:w-[320px] lg:w-[360px]" />
        <div className="flex items-center gap-3">
          <div className="h-9 w-[60px] rounded-control bg-accent/40" />
          <div className="size-9 rounded-full border border-hairline bg-tint" />
        </div>
      </header>
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-6 pb-16 pt-2 lg:px-12">
        <div className="mb-9 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <div className="h-5 w-8 rounded-control bg-tint" />
            <div className="h-5 w-24 rounded-control bg-tint" />
            <div className="h-5 w-20 rounded-control bg-tint" />
          </div>
          <div className="h-9 w-20 rounded-control border border-hairline bg-tint" />
        </div>
        <div className="grid grid-cols-1 gap-9 sm:grid-cols-2 lg:grid-cols-3">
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
