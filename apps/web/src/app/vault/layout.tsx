import type { Metadata } from "next";
import { Suspense } from "react";
import { loadVaultInitialData } from "@/features/vault/vault-server";
import { VaultShell } from "@/features/vault/vault-shell";

export const metadata: Metadata = {
  title: "Vault · UIDeck",
};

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
    <Suspense
      fallback={
        <div className="min-h-dvh bg-canvas text-ink" aria-busy="true" />
      }
    >
      <VaultLayoutContent>{children}</VaultLayoutContent>
    </Suspense>
  );
}
