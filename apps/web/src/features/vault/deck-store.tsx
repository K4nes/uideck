"use client";

import {
  extractDomainName,
  normalizeLibraryUrl,
  type Collection,
  type LibraryWithCollections,
  type PricingTier,
} from "@uideck/shared";
import * as React from "react";
import { ensureUniqueCollectionSlug } from "./vault-filters";
import type { VaultInitialData } from "./vault-server";

export interface DeckProfile {
  id: string;
  username: string;
  displayName: string;
  email: string;
}

export interface ExtensionTokenRecord {
  id: string;
  token: string;
  maskedToken: string;
  deviceLabel: string;
  lastUsedLabel: string;
  createdAt: string;
}

export interface AddLibraryDraft {
  url: string;
  collectionId: string | null;
  personalNote: string;
}

export interface UpdateLibraryPatch {
  name?: string;
  url?: string;
  pricing?: PricingTier;
  categories?: string[];
  stack?: string[];
  personalNote?: string | null;
}

export interface DeckStoreContextValue {
  libraries: LibraryWithCollections[];
  collections: Collection[];
  customCategories: string[];
  createCategory: (name: string) => string;
  profile: DeckProfile;
  theme: "dark" | "light";
  setTheme: (theme: "dark" | "light") => void;

  activeLibraryId: string | null;
  activeLibrary: LibraryWithCollections | null;
  openDetailSheet: (libraryId: string) => void;
  closeDetailSheet: () => void;

  isSearchOpen: boolean;
  setSearchOpen: (open: boolean) => void;

  isAddUrlOpen: boolean;
  addUrlDefaultCollectionId: string | null;
  openAddUrlModal: (defaultCollectionId?: string | null) => void;
  closeAddUrlModal: () => void;

  isConnectExtensionOpen: boolean;
  setConnectExtensionOpen: (open: boolean) => void;

  isNewCollectionOpen: boolean;
  setNewCollectionOpen: (open: boolean) => void;

  extensionTokens: ExtensionTokenRecord[];
  activeExtensionToken: ExtensionTokenRecord | null;
  generateExtensionToken: () => ExtensionTokenRecord;
  revokeExtensionToken: (tokenId: string) => void;

  addLibrary: (draft: AddLibraryDraft) => Promise<LibraryWithCollections>;
  updateLibrary: (
    libraryId: string,
    patch: UpdateLibraryPatch,
  ) => Promise<LibraryWithCollections>;
  updateLibraryNote: (libraryId: string, personalNote: string) => void;
  refreshLibrarySnapshot: (libraryId: string) => Promise<void>;
  toggleLibraryCollection: (
    libraryId: string,
    collectionId: string,
  ) => Promise<void>;
  deleteLibrary: (libraryId: string) => Promise<void>;

  createCollection: (input: {
    name: string;
    isPublic: boolean;
  }) => Promise<Collection>;
  renameCollection: (
    collectionId: string,
    name: string,
  ) => Promise<Collection | null>;
  toggleCollectionPublic: (
    collectionId: string,
    isPublic: boolean,
  ) => Promise<void>;
  toggleCollectionVisibility: (
    collectionId: string,
    isPublic: boolean,
  ) => Promise<void>;
  deleteCollection: (collectionId: string) => Promise<void>;
}

const DeckStoreContext = React.createContext<DeckStoreContextValue | null>(null);

function createClientId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  const hex = () =>
    Math.floor(Math.random() * 0xffff)
      .toString(16)
      .padStart(4, "0");
  return `${hex()}${hex()}-${hex()}-4${hex().slice(1)}-8${hex().slice(1)}-${hex()}${hex()}${hex()}`;
}

function createMockTokenValue(): { token: string; maskedToken: string } {
  const alphabet = "abcdef0123456789";
  let body = "";
  for (let i = 0; i < 24; i += 1) {
    body += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  const token = `uideck_${body}`;
  const maskedToken = `uideck_${body.slice(0, 4)}••••••••••••${body.slice(-4)}`;
  return { token, maskedToken };
}

interface ApiErrorPayload {
  error?: string;
}

interface LibraryResponseBody extends ApiErrorPayload {
  library: LibraryWithCollections;
}

interface LibraryCollectionsBody extends ApiErrorPayload {
  libraryId: string;
  collectionIds: string[];
}

interface CollectionResponseBody extends ApiErrorPayload {
  collection: Collection;
}

async function readPayload<T extends ApiErrorPayload>(
  response: Response,
): Promise<Partial<T> & ApiErrorPayload> {
  const payload: unknown = await response.json().catch(() => ({}));
  if (!payload || typeof payload !== "object") return {};
  return payload as Partial<T> & ApiErrorPayload;
}

function errorMessage(payload: ApiErrorPayload, fallback: string): string {
  return typeof payload.error === "string" && payload.error.trim()
    ? payload.error
    : fallback;
}

function buildUpdateBody(patch: UpdateLibraryPatch): {
  name?: string;
  url?: string;
  pricing?: PricingTier;
  categories?: string[];
  stack?: string[];
  personalNote?: string | null;
} {
  const body: {
    name?: string;
    url?: string;
    pricing?: PricingTier;
    categories?: string[];
    stack?: string[];
    personalNote?: string | null;
  } = {};

  if (patch.name !== undefined) {
    const trimmed = patch.name.trim();
    if (trimmed) body.name = trimmed;
  }
  if (patch.url !== undefined) {
    const trimmed = patch.url.trim();
    if (trimmed) {
      try {
        body.url = normalizeLibraryUrl(trimmed);
      } catch {
        body.url = trimmed;
      }
    }
  }
  if (patch.pricing !== undefined) body.pricing = patch.pricing;
  if (patch.categories !== undefined) {
    body.categories = patch.categories
      .map((tag) => tag.trim())
      .filter(Boolean);
  }
  if (patch.stack !== undefined) {
    body.stack = patch.stack.map((tag) => tag.trim()).filter(Boolean);
  }
  if (patch.personalNote !== undefined) {
    body.personalNote = patch.personalNote?.trim()
      ? patch.personalNote.trim()
      : null;
  }

  return body;
}

const INITIAL_EXTENSION_TOKENS: ExtensionTokenRecord[] = [
  {
    id: "ext-token-initial",
    token: "uideck_8f4a21d0c9b74e12a3189c2e",
    maskedToken: "uideck_8f4a••••••••••••9c2e",
    deviceLabel: "Chrome · macOS",
    lastUsedLabel: "2m ago",
    createdAt: "2026-12-17T10:00:00.000Z",
  },
];

const CUSTOM_CATEGORIES_EVENT = "uideck:custom-categories-change";

function readStoredCustomCategories(storageKey: string): string {
  if (typeof window === "undefined") return "[]";
  try {
    return window.localStorage.getItem(storageKey) ?? "[]";
  } catch {
    return "[]";
  }
}

function subscribeCustomCategories(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", callback);
  window.addEventListener(CUSTOM_CATEGORIES_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(CUSTOM_CATEGORIES_EVENT, callback);
  };
}

function parseCustomCategories(raw: string): string[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === "string");
  } catch {
    return [];
  }
}

export function DeckStoreProvider({
  initialData,
  children,
}: {
  initialData: VaultInitialData;
  children: React.ReactNode;
}) {
  const [libraries, setLibraries] = React.useState<LibraryWithCollections[]>(
    initialData.libraries,
  );
  const [collections, setCollections] = React.useState<Collection[]>(
    initialData.collections,
  );
  const customCategoriesKey = `uideck:custom-categories:${initialData.profile.id}`;
  const rawCustomCategories = React.useSyncExternalStore(
    subscribeCustomCategories,
    () => readStoredCustomCategories(customCategoriesKey),
    () => "[]",
  );
  const customCategories = React.useMemo(
    () => parseCustomCategories(rawCustomCategories),
    [rawCustomCategories],
  );
  const [theme, setThemeState] = React.useState<"dark" | "light">("dark");

  const [activeLibraryId, setActiveLibraryId] = React.useState<string | null>(
    null,
  );
  const [isSearchOpen, setSearchOpen] = React.useState(false);
  const [isAddUrlOpen, setIsAddUrlOpen] = React.useState(false);
  const [addUrlDefaultCollectionId, setAddUrlDefaultCollectionId] =
    React.useState<string | null>(null);
  const [isConnectExtensionOpen, setConnectExtensionOpen] =
    React.useState(false);
  const [isNewCollectionOpen, setNewCollectionOpen] = React.useState(false);
  const [extensionTokens, setExtensionTokens] = React.useState<
    ExtensionTokenRecord[]
  >(INITIAL_EXTENSION_TOKENS);

  const librariesRef = React.useRef(libraries);
  const collectionsRef = React.useRef(collections);
  const mountedRef = React.useRef(true);
  const noteTimersRef = React.useRef<Map<string, number>>(new Map());
  const noteRequestSeqRef = React.useRef<Map<string, number>>(new Map());
  const confirmedNotesRef = React.useRef<Map<string, string | null>>(
    new Map(
      initialData.libraries.map((library) => [
        library.id,
        library.personalNote,
      ]),
    ),
  );

  const profile = React.useMemo<DeckProfile>(
    () => ({
      id: initialData.profile.id,
      username: initialData.profile.username,
      displayName: initialData.profile.username,
      email: initialData.userEmail,
    }),
    [
      initialData.profile.id,
      initialData.profile.username,
      initialData.userEmail,
    ],
  );

  React.useEffect(() => {
    mountedRef.current = true;
    const noteTimers = noteTimersRef.current;
    return () => {
      mountedRef.current = false;
      for (const timerId of noteTimers.values()) {
        window.clearTimeout(timerId);
      }
      noteTimers.clear();
    };
  }, []);

  const createCategory = React.useCallback(
    (rawName: string) => {
      const normalized = rawName.replace(/\s+/g, " ").trim().slice(0, 40);
      if (!normalized) return normalized;

      const current = parseCustomCategories(
        readStoredCustomCategories(customCategoriesKey),
      );
      const key = normalized.toLowerCase();
      const existingInCustom = current.find(
        (item) => item.toLowerCase() === key,
      );
      if (existingInCustom) return existingInCustom;

      const existingInLibs = librariesRef.current
        .flatMap((lib) => lib.categories)
        .find((item) => item.trim().toLowerCase() === key);
      if (existingInLibs) return existingInLibs.trim();

      const next = [...current, normalized];
      if (typeof window !== "undefined") {
        try {
          window.localStorage.setItem(
            customCategoriesKey,
            JSON.stringify(next),
          );
          window.dispatchEvent(new Event(CUSTOM_CATEGORIES_EVENT));
        } catch {
          // Ignore quota/storage errors
        }
      }
      return normalized;
    },
    [customCategoriesKey],
  );

  React.useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const replaceLibraries = React.useCallback(
    (next: LibraryWithCollections[]) => {
      librariesRef.current = next;
      setLibraries(next);
    },
    [],
  );

  const replaceCollections = React.useCallback((next: Collection[]) => {
    collectionsRef.current = next;
    setCollections(next);
  }, []);

  const clearNoteTimer = React.useCallback((libraryId: string) => {
    const timerId = noteTimersRef.current.get(libraryId);
    if (timerId !== undefined) {
      window.clearTimeout(timerId);
      noteTimersRef.current.delete(libraryId);
    }
  }, []);

  const setTheme = React.useCallback((next: "dark" | "light") => {
    setThemeState(next);
    if (typeof document !== "undefined") {
      document.documentElement.dataset.theme = next;
    }
  }, []);

  const openDetailSheet = React.useCallback((libraryId: string) => {
    setActiveLibraryId(libraryId);
  }, []);

  const closeDetailSheet = React.useCallback(() => {
    setActiveLibraryId(null);
  }, []);

  const openAddUrlModal = React.useCallback(
    (defaultCollectionId: string | null = null) => {
      setAddUrlDefaultCollectionId(defaultCollectionId);
      setIsAddUrlOpen(true);
    },
    [],
  );

  const closeAddUrlModal = React.useCallback(() => {
    setIsAddUrlOpen(false);
  }, []);

  const addLibrary = React.useCallback(
    async (draft: AddLibraryDraft): Promise<LibraryWithCollections> => {
      let response: Response;
      try {
        response = await fetch("/api/libraries", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            url: draft.url,
            collectionIds: draft.collectionId ? [draft.collectionId] : [],
            personalNote: draft.personalNote.trim()
              ? draft.personalNote.trim()
              : null,
          }),
        });
      } catch {
        throw new Error("Failed to add library");
      }

      const payload = await readPayload<LibraryResponseBody>(response);
      if (!response.ok || !payload.library) {
        throw new Error(errorMessage(payload, "Failed to add library"));
      }

      const created = payload.library;
      replaceLibraries([
        created,
        ...librariesRef.current.filter((item) => item.id !== created.id),
      ]);
      confirmedNotesRef.current.set(created.id, created.personalNote);
      return created;
    },
    [replaceLibraries],
  );

  const updateLibrary = React.useCallback(
    async (
      libraryId: string,
      patch: UpdateLibraryPatch,
    ): Promise<LibraryWithCollections> => {
      clearNoteTimer(libraryId);
      noteRequestSeqRef.current.set(
        libraryId,
        (noteRequestSeqRef.current.get(libraryId) ?? 0) + 1,
      );
      const previousLibraries = librariesRef.current;
      const body = buildUpdateBody(patch);

      replaceLibraries(
        previousLibraries.map((item) => {
          if (item.id !== libraryId) return item;
          const nextUrl = body.url ?? item.url;
          return {
            ...item,
            name: body.name ?? item.name,
            url: nextUrl,
            domain: body.url ? extractDomainName(nextUrl) : item.domain,
            pricing: body.pricing ?? item.pricing,
            categories: body.categories ?? item.categories,
            stack: body.stack ?? item.stack,
            personalNote:
              body.personalNote !== undefined
                ? body.personalNote
                : item.personalNote,
          };
        }),
      );

      try {
        const response = await fetch(`/api/libraries/${libraryId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const payload = await readPayload<LibraryResponseBody>(response);
        if (!response.ok || !payload.library) {
          throw new Error(errorMessage(payload, "Failed to update library"));
        }

        if (!mountedRef.current) return payload.library;
        const updated = payload.library;
        const currentLibraries = librariesRef.current;
        replaceLibraries(
          currentLibraries.some((item) => item.id === libraryId)
            ? currentLibraries.map((item) =>
                item.id === libraryId ? updated : item,
              )
            : [updated, ...currentLibraries],
        );
        confirmedNotesRef.current.set(libraryId, updated.personalNote);
        return updated;
      } catch (error) {
        if (mountedRef.current) replaceLibraries(previousLibraries);
        throw error instanceof Error
          ? error
          : new Error("Failed to update library");
      }
    },
    [clearNoteTimer, replaceLibraries],
  );

  const updateLibraryNote = React.useCallback(
    (libraryId: string, personalNote: string) => {
      const optimisticNote = personalNote.length > 0 ? personalNote : null;
      replaceLibraries(
        librariesRef.current.map((item) =>
          item.id === libraryId
            ? { ...item, personalNote: optimisticNote }
            : item,
        ),
      );

      clearNoteTimer(libraryId);
      const timerId = window.setTimeout(() => {
        noteTimersRef.current.delete(libraryId);
        const sequence = (noteRequestSeqRef.current.get(libraryId) ?? 0) + 1;
        noteRequestSeqRef.current.set(libraryId, sequence);
        const bodyNote = personalNote.trim() ? personalNote : null;

        void (async () => {
          try {
            const response = await fetch(`/api/libraries/${libraryId}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ personalNote: bodyNote }),
            });
            const payload = await readPayload<LibraryResponseBody>(response);
            if (!response.ok || !payload.library) {
              throw new Error(errorMessage(payload, "Failed to update note"));
            }
            if (!mountedRef.current) return;
            if (noteRequestSeqRef.current.get(libraryId) !== sequence) return;

            const updated = payload.library;
            confirmedNotesRef.current.set(libraryId, updated.personalNote);
            const hasPending = noteTimersRef.current.has(libraryId);
            const currentLibraries = librariesRef.current;
            if (!currentLibraries.some((item) => item.id === libraryId)) {
              return;
            }
            replaceLibraries(
              currentLibraries.map((item) => {
                if (item.id !== libraryId) return item;
                return {
                  ...updated,
                  personalNote: hasPending
                    ? item.personalNote
                    : updated.personalNote,
                  collectionIds: item.collectionIds,
                };
              }),
            );
          } catch {
            if (!mountedRef.current) return;
            if (noteRequestSeqRef.current.get(libraryId) !== sequence) return;
            if (noteTimersRef.current.has(libraryId)) return;
            const confirmed = confirmedNotesRef.current.get(libraryId) ?? null;
            const currentLibraries = librariesRef.current;
            if (!currentLibraries.some((item) => item.id === libraryId)) {
              return;
            }
            replaceLibraries(
              currentLibraries.map((item) =>
                item.id === libraryId
                  ? { ...item, personalNote: confirmed }
                  : item,
              ),
            );
          }
        })();
      }, 500);
      noteTimersRef.current.set(libraryId, timerId);
    },
    [clearNoteTimer, replaceLibraries],
  );

  const refreshLibrarySnapshot = React.useCallback(
    async (libraryId: string): Promise<void> => {
      const previousLibraries = librariesRef.current;
      const target = previousLibraries.find((item) => item.id === libraryId);
      if (!target) return;

      replaceLibraries(
        previousLibraries.map((item) =>
          item.id === libraryId
            ? { ...item, enrichmentStatus: "pending" }
            : item,
        ),
      );

      try {
        const response = await fetch(
          `/api/libraries/${libraryId}/refresh-snapshot`,
          { method: "POST" },
        );
        const payload = await readPayload<LibraryResponseBody>(response);
        if (!response.ok || !payload.library) {
          throw new Error(errorMessage(payload, "Failed to refresh snapshot"));
        }
        if (!mountedRef.current) return;
        const updated = payload.library;
        replaceLibraries(
          librariesRef.current.map((item) =>
            item.id === libraryId ? updated : item,
          ),
        );
      } catch {
        if (!mountedRef.current) return;
        replaceLibraries(
          librariesRef.current.map((item) =>
            item.id === libraryId ? target : item,
          ),
        );
      }
    },
    [replaceLibraries],
  );

  const toggleLibraryCollection = React.useCallback(
    async (libraryId: string, collectionId: string): Promise<void> => {
      const current = librariesRef.current.find(
        (item) => item.id === libraryId,
      );
      if (!current) return;

      const previousCollectionIds = current.collectionIds;
      const nextCollectionIds = previousCollectionIds.includes(collectionId)
        ? previousCollectionIds.filter((id) => id !== collectionId)
        : [...previousCollectionIds, collectionId];

      replaceLibraries(
        librariesRef.current.map((item) =>
          item.id === libraryId
            ? { ...item, collectionIds: nextCollectionIds }
            : item,
        ),
      );

      try {
        const response = await fetch(`/api/libraries/${libraryId}/collections`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ collectionIds: nextCollectionIds }),
        });
        const payload = await readPayload<LibraryCollectionsBody>(response);
        if (!response.ok) {
          throw new Error(errorMessage(payload, "Failed to update collections"));
        }
        if (!mountedRef.current) return;
        const serverCollectionIds = Array.isArray(payload.collectionIds)
          ? payload.collectionIds
          : nextCollectionIds;
        replaceLibraries(
          librariesRef.current.map((item) =>
            item.id === libraryId
              ? { ...item, collectionIds: serverCollectionIds }
              : item,
          ),
        );
      } catch {
        if (!mountedRef.current) return;
        replaceLibraries(
          librariesRef.current.map((item) =>
            item.id === libraryId
              ? { ...item, collectionIds: previousCollectionIds }
              : item,
          ),
        );
      }
    },
    [replaceLibraries],
  );

  const deleteLibrary = React.useCallback(
    async (libraryId: string): Promise<void> => {
      clearNoteTimer(libraryId);
      noteRequestSeqRef.current.set(
        libraryId,
        (noteRequestSeqRef.current.get(libraryId) ?? 0) + 1,
      );
      const previousLibraries = librariesRef.current;
      replaceLibraries(
        previousLibraries.filter((item) => item.id !== libraryId),
      );
      setActiveLibraryId((prev) => (prev === libraryId ? null : prev));

      try {
        const response = await fetch(`/api/libraries/${libraryId}`, {
          method: "DELETE",
        });
        const payload = await readPayload<ApiErrorPayload>(response);
        if (!response.ok) {
          throw new Error(errorMessage(payload, "Failed to delete library"));
        }
        if (!mountedRef.current) return;
        confirmedNotesRef.current.delete(libraryId);
      } catch {
        if (!mountedRef.current) return;
        replaceLibraries(previousLibraries);
      }
    },
    [clearNoteTimer, replaceLibraries],
  );

  const createCollection = React.useCallback(
    async (input: { name: string; isPublic: boolean }): Promise<Collection> => {
      let response: Response;
      try {
        response = await fetch("/api/collections", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: input.name.trim(),
            visibility: input.isPublic ? "public" : "private",
          }),
        });
      } catch {
        throw new Error("Failed to create collection");
      }

      const payload = await readPayload<CollectionResponseBody>(response);
      if (!response.ok || !payload.collection) {
        throw new Error(errorMessage(payload, "Failed to create collection"));
      }

      const created = payload.collection;
      replaceCollections([created, ...collectionsRef.current]);
      return created;
    },
    [replaceCollections],
  );

  const renameCollection = React.useCallback(
    async (
      collectionId: string,
      name: string,
    ): Promise<Collection | null> => {
      const trimmedName = name.trim();
      if (!trimmedName) return null;

      const previousCollections = collectionsRef.current;
      const existing = previousCollections.find(
        (item) => item.id === collectionId,
      );
      if (!existing) return null;

      const optimistic: Collection = {
        ...existing,
        name: trimmedName,
        slug: ensureUniqueCollectionSlug(
          trimmedName,
          previousCollections,
          collectionId,
        ),
      };
      replaceCollections(
        previousCollections.map((item) =>
          item.id === collectionId ? optimistic : item,
        ),
      );

      try {
        const response = await fetch(`/api/collections/${collectionId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: trimmedName }),
        });
        const payload = await readPayload<CollectionResponseBody>(response);
        if (!response.ok || !payload.collection) {
          throw new Error(errorMessage(payload, "Failed to rename collection"));
        }
        if (!mountedRef.current) return payload.collection;
        const updated = payload.collection;
        replaceCollections(
          collectionsRef.current.map((item) =>
            item.id === collectionId ? updated : item,
          ),
        );
        return updated;
      } catch (error) {
        if (mountedRef.current) replaceCollections(previousCollections);
        throw error instanceof Error
          ? error
          : new Error("Failed to rename collection");
      }
    },
    [replaceCollections],
  );

  const toggleCollectionPublic = React.useCallback(
    async (collectionId: string, isPublic: boolean): Promise<void> => {
      const previousCollections = collectionsRef.current;
      const existing = previousCollections.find(
        (item) => item.id === collectionId,
      );
      if (!existing) return;

      replaceCollections(
        previousCollections.map((item) =>
          item.id === collectionId ? { ...item, isPublic } : item,
        ),
      );

      try {
        const response = await fetch(`/api/collections/${collectionId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            visibility: isPublic ? "public" : "private",
          }),
        });
        const payload = await readPayload<CollectionResponseBody>(response);
        if (!response.ok || !payload.collection) {
          throw new Error(errorMessage(payload, "Failed to update collection"));
        }
        if (!mountedRef.current) return;
        const updated = payload.collection;
        replaceCollections(
          collectionsRef.current.map((item) =>
            item.id === collectionId ? updated : item,
          ),
        );
      } catch {
        if (!mountedRef.current) return;
        replaceCollections(previousCollections);
      }
    },
    [replaceCollections],
  );

  const deleteCollection = React.useCallback(
    async (collectionId: string): Promise<void> => {
      const previousCollections = collectionsRef.current;
      const previousLibraries = librariesRef.current;
      replaceCollections(
        previousCollections.filter((item) => item.id !== collectionId),
      );
      replaceLibraries(
        previousLibraries.map((library) => ({
          ...library,
          collectionIds: library.collectionIds.filter(
            (id) => id !== collectionId,
          ),
        })),
      );

      try {
        const response = await fetch(`/api/collections/${collectionId}`, {
          method: "DELETE",
        });
        const payload = await readPayload<ApiErrorPayload>(response);
        if (!response.ok) {
          throw new Error(errorMessage(payload, "Failed to delete collection"));
        }
      } catch {
        if (!mountedRef.current) return;
        replaceCollections(previousCollections);
        replaceLibraries(previousLibraries);
      }
    },
    [replaceCollections, replaceLibraries],
  );

  const generateExtensionToken = React.useCallback((): ExtensionTokenRecord => {
    const { token, maskedToken } = createMockTokenValue();
    const record: ExtensionTokenRecord = {
      id: createClientId(),
      token,
      maskedToken,
      deviceLabel: "Chrome · Desktop",
      lastUsedLabel: "Just now",
      createdAt: new Date().toISOString(),
    };
    setExtensionTokens((prev) => [record, ...prev]);
    return record;
  }, []);

  const revokeExtensionToken = React.useCallback((tokenId: string) => {
    setExtensionTokens((prev) => prev.filter((item) => item.id !== tokenId));
  }, []);

  const activeLibrary = React.useMemo(
    () =>
      activeLibraryId
        ? (libraries.find((library) => library.id === activeLibraryId) ?? null)
        : null,
    [activeLibraryId, libraries],
  );

  const value = React.useMemo<DeckStoreContextValue>(
    () => ({
      libraries,
      collections,
      customCategories,
      createCategory,
      profile,
      theme,
      setTheme,
      activeLibraryId,
      activeLibrary,
      openDetailSheet,
      closeDetailSheet,
      isSearchOpen,
      setSearchOpen,
      isAddUrlOpen,
      addUrlDefaultCollectionId,
      openAddUrlModal,
      closeAddUrlModal,
      isConnectExtensionOpen,
      setConnectExtensionOpen,
      isNewCollectionOpen,
      setNewCollectionOpen,
      extensionTokens,
      activeExtensionToken: extensionTokens[0] ?? null,
      generateExtensionToken,
      revokeExtensionToken,
      addLibrary,
      updateLibrary,
      updateLibraryNote,
      refreshLibrarySnapshot,
      toggleLibraryCollection,
      deleteLibrary,
      createCollection,
      renameCollection,
      toggleCollectionPublic,
      toggleCollectionVisibility: toggleCollectionPublic,
      deleteCollection,
    }),
    [
      libraries,
      collections,
      customCategories,
      createCategory,
      profile,
      theme,
      setTheme,
      activeLibraryId,
      activeLibrary,
      openDetailSheet,
      closeDetailSheet,
      isSearchOpen,
      isAddUrlOpen,
      addUrlDefaultCollectionId,
      openAddUrlModal,
      closeAddUrlModal,
      isConnectExtensionOpen,
      isNewCollectionOpen,
      extensionTokens,
      generateExtensionToken,
      revokeExtensionToken,
      addLibrary,
      updateLibrary,
      updateLibraryNote,
      refreshLibrarySnapshot,
      toggleLibraryCollection,
      deleteLibrary,
      createCollection,
      renameCollection,
      toggleCollectionPublic,
      deleteCollection,
    ],
  );

  return (
    <DeckStoreContext.Provider value={value}>
      {children}
    </DeckStoreContext.Provider>
  );
}

export function useDeckStore(): DeckStoreContextValue {
  const ctx = React.useContext(DeckStoreContext);
  if (!ctx) {
    throw new Error("useDeckStore must be used inside DeckStoreProvider");
  }
  return ctx;
}
