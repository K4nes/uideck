import type { User } from "@supabase/supabase-js";
import {
  UuidSchema,
  slugifyCollectionName,
  type LibraryWithCollections,
} from "@uideck/shared";
import { NextResponse } from "next/server";
import { z } from "zod";
import type { Tables } from "@/lib/supabase/database.types";
import { mapLibraryRow } from "@/lib/supabase/mappers";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type ServerSupabaseClient = Awaited<
  ReturnType<typeof createSupabaseServerClient>
>;

export type RouteAuthResult =
  | { ok: true; supabase: ServerSupabaseClient; user: User }
  | { ok: false; response: NextResponse };

export interface CollectionLibraryLink {
  collection_id: string;
  library_id: string;
}

export function errorResponse(message: string, status: number): NextResponse {
  return NextResponse.json({ error: message }, { status });
}

export async function authenticateRoute(): Promise<RouteAuthResult> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return { ok: false, response: errorResponse("Unauthorized", 401) };
  }

  return { ok: true, supabase, user };
}

export async function parseJsonBody(
  request: Request,
): Promise<
  { ok: true; data: unknown } | { ok: false; response: NextResponse }
> {
  try {
    const data: unknown = await request.json();
    return { ok: true, data };
  } catch {
    return {
      ok: false,
      response: errorResponse("Invalid JSON request body", 400),
    };
  }
}

export function formatZodError(error: z.ZodError): string {
  return error.issues.map((issue) => issue.message).join("; ");
}

export function validateInput<T>(
  schema: z.ZodType<T>,
  data: unknown,
): { ok: true; data: T } | { ok: false; response: NextResponse } {
  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    return { ok: false, response: errorResponse(formatZodError(parsed.error), 400) };
  }
  return { ok: true, data: parsed.data };
}

export function validateUuidParam(
  id: string,
): { ok: true; id: string } | { ok: false; response: NextResponse } {
  const parsed = UuidSchema.safeParse(id);
  if (!parsed.success) {
    return { ok: false, response: errorResponse("Invalid resource ID", 400) };
  }
  return { ok: true, id: parsed.data };
}

export function groupCollectionIdsByLibrary(
  links: readonly CollectionLibraryLink[],
): Map<string, string[]> {
  const grouped = new Map<string, string[]>();
  for (const link of links) {
    const existing = grouped.get(link.library_id);
    if (existing) {
      existing.push(link.collection_id);
    } else {
      grouped.set(link.library_id, [link.collection_id]);
    }
  }
  return grouped;
}

export function toLibraryWithCollections(
  row: Tables<"libraries">,
  collectionIds: readonly string[],
): LibraryWithCollections {
  return { ...mapLibraryRow(row), collectionIds: [...collectionIds] };
}

export async function getLibraryWithCollections(
  supabase: ServerSupabaseClient,
  row: Tables<"libraries">,
): Promise<LibraryWithCollections> {
  const { data, error } = await supabase
    .from("collection_libraries")
    .select("collection_id")
    .eq("library_id", row.id);

  if (error) {
    throw new Error(`Failed to load library collections: ${error.message}`);
  }

  const collectionIds = (data ?? []).map((entry) => entry.collection_id);
  return toLibraryWithCollections(row, collectionIds);
}

export function buildUniqueCollectionSlug(
  name: string,
  takenSlugs: Iterable<string>,
): string {
  const taken = new Set(takenSlugs);
  const baseSlug = slugifyCollectionName(name);
  if (!taken.has(baseSlug)) return baseSlug;

  let suffix = 2;
  while (true) {
    const suffixText = `-${suffix}`;
    const maxBaseLength = Math.max(1, 80 - suffixText.length);
    const trimmedBase = baseSlug
      .slice(0, maxBaseLength)
      .replace(/-+$/g, "");
    const candidate = `${trimmedBase || "collection"}${suffixText}`;
    if (!taken.has(candidate)) return candidate;
    suffix += 1;
  }
}
