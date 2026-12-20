"use client";

import * as React from "react";
import { ConnectExtensionModal } from "@/features/capture/connect-extension-modal";
import { NewCollectionModal } from "@/features/collections/new-collection-modal";
import { AddUrlModal } from "./add-url-modal";
import { DeckStoreProvider } from "./deck-store";
import { LibraryDetailSheet } from "./library-detail-sheet";
import { SearchCommandDialog } from "./search-command-dialog";
import { VaultTopbar } from "./vault-topbar";
import type { VaultInitialData } from "./vault-server";

export function VaultShell({
  initialData,
  children,
}: {
  initialData: VaultInitialData;
  children: React.ReactNode;
}) {
  return (
    <DeckStoreProvider initialData={initialData}>
      <div className="flex min-h-dvh flex-col bg-canvas text-ink">
        <VaultTopbar />
        <main className="flex-1">{children}</main>
      </div>
      <LibraryDetailSheet />
      <SearchCommandDialog />
      <AddUrlModal />
      <ConnectExtensionModal />
      <NewCollectionModal />
    </DeckStoreProvider>
  );
}
