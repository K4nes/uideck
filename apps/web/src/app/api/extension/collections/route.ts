import { NextResponse } from "next/server";
import { verifyExtensionBearerToken } from "@/features/capture/extension-tokens";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { mapCollectionRow } from "@/lib/supabase/mappers";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

export async function GET(request: Request) {
  const auth = await verifyExtensionBearerToken(request, ["collections:read"]);
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.error },
      { status: auth.status, headers: NO_STORE_HEADERS },
    );
  }

  const admin = createSupabaseAdminClient();
  const [collectionsResult, categoriesResult] = await Promise.all([
    admin
      .from("collections")
      .select("*")
      .eq("user_id", auth.userId)
      .order("created_at", { ascending: false }),
    admin
      .from("categories")
      .select("id, name, created_at")
      .eq("user_id", auth.userId)
      .order("created_at", { ascending: true }),
  ]);

  if (collectionsResult.error) {
    return NextResponse.json(
      { error: "Failed to load collections" },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }

  if (categoriesResult.error) {
    return NextResponse.json(
      { error: "Failed to load categories" },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }

  const collections = (collectionsResult.data ?? []).map(mapCollectionRow);
  const categories = (categoriesResult.data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    createdAt: row.created_at,
  }));

  return NextResponse.json(
    { collections, categories },
    { headers: NO_STORE_HEADERS },
  );
}
