import {
  generateReadableUsername,
  type Collection,
  type LibraryWithCollections,
  type UserProfile,
} from "@uideck/shared";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import {
  mapCollectionRow,
  mapLibraryRow,
  mapProfileRow,
} from "@/lib/supabase/mappers";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface CategoryRecord {
  id: string;
  name: string;
  createdAt: string;
}

export interface VaultInitialData {
  userEmail: string;
  profile: UserProfile;
  libraries: LibraryWithCollections[];
  collections: Collection[];
  categories: CategoryRecord[];
}

type SupabaseServerClient = Awaited<
  ReturnType<typeof createSupabaseServerClient>
>;

const UNIQUE_VIOLATION_CODE = "23505";
const MAX_PROFILE_ATTEMPTS = 5;

async function ensureProfile(
  supabase: SupabaseServerClient,
  userId: string,
): Promise<UserProfile> {
  const { data: existing, error: selectError } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();

  if (selectError) {
    throw new Error(`Failed to load profile: ${selectError.message}`);
  }
  if (existing) {
    return mapProfileRow(existing);
  }

  for (let attempt = 0; attempt < MAX_PROFILE_ATTEMPTS; attempt += 1) {
    const username = generateReadableUsername();
    const { data: inserted, error: insertError } = await supabase
      .from("profiles")
      .insert({ id: userId, username })
      .select("*")
      .single();

    if (!insertError && inserted) {
      return mapProfileRow(inserted);
    }

    if (insertError?.code === UNIQUE_VIOLATION_CODE) {
      // A concurrent request may have created the row; re-read before retrying.
      const { data: raced } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .maybeSingle();
      if (raced) {
        return mapProfileRow(raced);
      }
      continue;
    }

    if (insertError) {
      throw new Error(`Failed to create profile: ${insertError.message}`);
    }
  }

  throw new Error("Failed to create profile after several attempts");
}

export async function loadVaultInitialData(): Promise<VaultInitialData> {
  await io();

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  const profile = await ensureProfile(supabase, user.id);

  const [librariesResult, collectionsResult, linksResult, categoriesResult] =
    await Promise.all([
      supabase
        .from("libraries")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("collections")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("collection_libraries")
        .select("collection_id, library_id"),
      supabase
        .from("categories")
        .select("id, name, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: true }),
    ]);

  if (librariesResult.error) {
    throw new Error(`Failed to load libraries: ${librariesResult.error.message}`);
  }
  if (collectionsResult.error) {
    throw new Error(
      `Failed to load collections: ${collectionsResult.error.message}`,
    );
  }
  if (linksResult.error) {
    throw new Error(
      `Failed to load collection links: ${linksResult.error.message}`,
    );
  }
  if (categoriesResult.error) {
    throw new Error(
      `Failed to load categories: ${categoriesResult.error.message}`,
    );
  }

  const collectionIdsByLibrary = new Map<string, string[]>();
  for (const link of linksResult.data ?? []) {
    const existing = collectionIdsByLibrary.get(link.library_id);
    if (existing) {
      existing.push(link.collection_id);
    } else {
      collectionIdsByLibrary.set(link.library_id, [link.collection_id]);
    }
  }

  const libraries: LibraryWithCollections[] = (librariesResult.data ?? []).map(
    (row) => ({
      ...mapLibraryRow(row),
      collectionIds: collectionIdsByLibrary.get(row.id) ?? [],
    }),
  );

  const collections: Collection[] = (collectionsResult.data ?? []).map(
    mapCollectionRow,
  );

  return {
    userEmail: user.email ?? "",
    profile,
    libraries,
    collections,
    categories: (categoriesResult.data ?? []).map((row) => ({
      id: row.id,
      name: row.name,
      createdAt: row.created_at,
    })),
  };
}
