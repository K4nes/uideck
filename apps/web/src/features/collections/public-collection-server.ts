import {
  PublicCollectionViewSchema,
  type PublicCollectionView,
} from "@uideck/shared";
import { cache } from "react";
import { createSupabaseServerClient, hasSupabasePublicEnv } from "@/lib/supabase";

/**
 * Loads a public collection shelf via the safe SECURITY DEFINER RPC
 * `get_public_collection`, which never exposes `personal_note`, email, or
 * `enrichment_meta`. Returns `null` when missing, private, or invalid.
 */
export const loadPublicCollection = cache(
  async (
    username: string,
    slug: string,
  ): Promise<PublicCollectionView | null> => {
    const cleanUsername = username.trim().toLowerCase();
    const cleanSlug = slug.trim();
    if (!cleanUsername || !cleanSlug) {
      return null;
    }
    if (!hasSupabasePublicEnv()) {
      return null;
    }

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.rpc("get_public_collection", {
      p_username: cleanUsername,
      p_slug: cleanSlug,
    });

    if (error || !data) {
      return null;
    }

    const parsed = PublicCollectionViewSchema.safeParse(data);
    return parsed.success ? parsed.data : null;
  },
);
