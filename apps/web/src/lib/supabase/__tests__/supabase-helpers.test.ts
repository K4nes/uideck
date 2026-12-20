import { describe, expect, it } from "vitest";
import {
  getSupabaseAdminEnv,
  getSupabasePublicEnv,
  hasSupabasePublicEnv,
} from "../env";
import {
  buildScreenshotObjectPath,
  mapCollectionRow,
  mapExtensionTokenRow,
  mapLibraryRow,
  mapProfileRow,
} from "../mappers";
import { isProtectedPath, resolveAuthRedirect } from "../proxy";

const USER_ID = "11111111-1111-4111-8111-111111111111";
const LIBRARY_ID = "22222222-2222-4222-8222-222222222222";
const COLLECTION_ID = "33333333-3333-4333-8333-333333333333";
const TOKEN_ID = "44444444-4444-4444-8444-444444444444";
const CREATED_AT = "2026-12-17T08:00:00.000Z";

describe("Supabase env validation", () => {
  it("detects missing public env cleanly", () => {
    expect(hasSupabasePublicEnv({} as NodeJS.ProcessEnv)).toBe(false);
    expect(() => getSupabasePublicEnv({} as NodeJS.ProcessEnv)).toThrow(
      /Missing or invalid Supabase public configuration/,
    );
  });

  it("parses valid public and admin env", () => {
    const env = {
      NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key-123",
      SUPABASE_SERVICE_ROLE_KEY: "service-role-456",
    } as unknown as NodeJS.ProcessEnv;

    expect(hasSupabasePublicEnv(env)).toBe(true);
    expect(getSupabasePublicEnv(env)).toEqual({
      url: "https://example.supabase.co",
      anonKey: "anon-key-123",
    });
    expect(getSupabaseAdminEnv(env)).toEqual({
      url: "https://example.supabase.co",
      anonKey: "anon-key-123",
      serviceRoleKey: "service-role-456",
    });
  });
});

describe("Next.js proxy auth redirects", () => {
  it("protects /vault and nested /vault/* routes", () => {
    expect(isProtectedPath("/vault")).toBe(true);
    expect(isProtectedPath("/vault/collections")).toBe(true);
    expect(isProtectedPath("/vault-public")).toBe(false);
    expect(isProtectedPath("/")).toBe(false);
    expect(isProtectedPath("/u/quiet-moss-42/saas")).toBe(false);
  });

  it("redirects unauthenticated users away from /vault to /login with next param", () => {
    expect(resolveAuthRedirect("/vault", false)).toBe("/login?next=%2Fvault");
    expect(resolveAuthRedirect("/vault/collections", false)).toBe(
      "/login?next=%2Fvault%2Fcollections",
    );
  });

  it("redirects authenticated users from /login directly to /vault", () => {
    expect(resolveAuthRedirect("/login", true)).toBe("/vault");
  });

  it("allows public and authenticated valid routes through", () => {
    expect(resolveAuthRedirect("/", false)).toBeNull();
    expect(resolveAuthRedirect("/", true)).toBeNull();
    expect(resolveAuthRedirect("/login", false)).toBeNull();
    expect(resolveAuthRedirect("/vault", true)).toBeNull();
    expect(resolveAuthRedirect("/u/quiet-moss-42/heroes", false)).toBeNull();
  });
});

describe("Supabase row mappers & screenshot paths", () => {
  it("maps profiles row to UserProfile", () => {
    expect(
      mapProfileRow({
        id: USER_ID,
        username: "quiet-moss-42",
        created_at: CREATED_AT,
      }),
    ).toEqual({
      id: USER_ID,
      username: "quiet-moss-42",
      createdAt: CREATED_AT,
    });
  });

  it("maps libraries row to Library with enrichment metadata", () => {
    const mapped = mapLibraryRow({
      id: LIBRARY_ID,
      user_id: USER_ID,
      url: "https://reactbits.dev",
      domain: "reactbits.dev",
      name: "React Bits",
      screenshot_url: "https://example.supabase.co/storage/v1/object/public/screenshots/1.png",
      pricing: "free",
      stack: ["Tailwind", "Motion"],
      categories: ["Animations", "Backgrounds"],
      search_keywords: ["animated background", "marquee"],
      personal_note: "Great hero shaders",
      enrichment_status: "ready",
      enrichment_meta: {
        version: 1,
        model: "gemini-decision-2",
        sources: { pricing: "decision_api", stack: "dom_heuristic" },
        confidence: 0.92,
        userEditedFields: ["personalNote"],
        lastEnrichedAt: CREATED_AT,
        errorMessage: null,
      },
      created_at: CREATED_AT,
    });

    expect(mapped.userId).toBe(USER_ID);
    expect(mapped.enrichmentStatus).toBe("ready");
    expect(mapped.enrichmentMeta?.userEditedFields).toEqual(["personalNote"]);
  });

  it("maps collections and extension_tokens rows", () => {
    expect(
      mapCollectionRow({
        id: COLLECTION_ID,
        user_id: USER_ID,
        name: "Hero & Shaders",
        slug: "hero-shaders",
        is_public: true,
        created_at: CREATED_AT,
      }),
    ).toEqual({
      id: COLLECTION_ID,
      userId: USER_ID,
      name: "Hero & Shaders",
      slug: "hero-shaders",
      isPublic: true,
      createdAt: CREATED_AT,
    });

    expect(
      mapExtensionTokenRow({
        id: TOKEN_ID,
        user_id: USER_ID,
        token_hash: "a".repeat(64),
        label: "Chrome Laptop",
        scopes: ["capture:write", "collections:read"],
        last_used_at: null,
        revoked_at: null,
        created_at: CREATED_AT,
      }).scopes,
    ).toEqual(["capture:write", "collections:read"]);
  });

  it("builds user-scoped screenshot object paths and rejects traversal", () => {
    expect(buildScreenshotObjectPath(USER_ID, LIBRARY_ID, "webp")).toBe(
      `${USER_ID}/${LIBRARY_ID}.webp`,
    );
    expect(() => buildScreenshotObjectPath("../other", LIBRARY_ID)).toThrow(
      /must not contain slashes/,
    );
  });
});
