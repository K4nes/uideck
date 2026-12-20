import { test as base } from '@e2e-dev/web';

export interface SeedCategoryInput {
  name: string;
}

export interface SeedLibraryInput {
  name: string;
  url: string;
  domain: string;
  pricing?: 'free' | 'paid';
  categories?: string[];
  personalNote?: string | null;
  searchKeywords?: string[];
}

export interface SeedCollectionInput {
  name: string;
  slug: string;
  isPublic?: boolean;
}

export interface E2ERecord {
  id: string;
}

export interface E2EDataFixture {
  getUsername: () => Promise<string>;
  seedCategory: (input: SeedCategoryInput) => Promise<E2ERecord>;
  seedLibrary: (input: SeedLibraryInput) => Promise<E2ERecord>;
  seedCollection: (input: SeedCollectionInput) => Promise<E2ERecord>;
  linkLibraryToCollection: (
    collectionId: string,
    libraryId: string,
  ) => Promise<void>;
  trackCategoryName: (name: string) => void;
  trackLibraryUrl: (url: string) => void;
  trackCollectionSlug: (slug: string) => void;
}

function readSupabaseAdminConfig(): {
  url: string;
  key: string;
  email: string;
} {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key =
    process.env.SUPABASE_SECRET_KEY?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const email = process.env.E2E_TEST_EMAIL?.trim();

  if (!url || !key || !email) {
    throw new Error(
      'Missing NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_SECRET_KEY), or E2E_TEST_EMAIL.',
    );
  }

  return { url, key, email };
}

let cachedUserId: string | null = null;

async function resolveTestUserId(
  url: string,
  headers: Record<string, string>,
  email: string,
): Promise<string> {
  if (cachedUserId) return cachedUserId;

  const targetEmail = email.toLowerCase();
  const res = await fetch(`${url}/auth/v1/admin/users?page=1&per_page=200`, {
    headers,
  });
  if (!res.ok) {
    throw new Error(`Failed to list Supabase users (${res.status}).`);
  }

  const payload = (await res.json()) as {
    users?: Array<{ id: string; email?: string }>;
  };
  const match = (payload.users ?? []).find(
    (user) => user.email?.toLowerCase() === targetEmail,
  );
  if (!match) {
    throw new Error(`E2E test user "${email}" not found in Supabase Auth.`);
  }

  cachedUserId = match.id;
  return match.id;
}

export const test = base.extend<{ e2eData: E2EDataFixture }>({
  e2eData: [
    async ({}, use) => {
      const { url, key, email } = readSupabaseAdminConfig();
      const headers = {
        apikey: key,
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        Prefer: 'return=representation',
      };
      const userId = await resolveTestUserId(url, headers, email);

      const categoryIds = new Set<string>();
      const categoryNames = new Set<string>();
      const libraryIds = new Set<string>();
      const libraryUrls = new Set<string>();
      const collectionIds = new Set<string>();
      const collectionSlugs = new Set<string>();

      try {
        await use({
          async getUsername() {
            const res = await fetch(
              `${url}/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}&select=username`,
              { headers },
            );
            if (!res.ok) {
              throw new Error(
                `Failed to load test user profile (${res.status}): ${await res.text()}`,
              );
            }
            const rows = (await res.json()) as Array<{ username?: string }>;
            const username = rows[0]?.username?.trim();
            if (!username) {
              throw new Error('Test user profile has no username yet.');
            }
            return username;
          },

          async seedCategory({ name }) {
            const res = await fetch(`${url}/rest/v1/categories`, {
              method: 'POST',
              headers,
              body: JSON.stringify({ user_id: userId, name }),
            });
            if (!res.ok) {
              throw new Error(
                `Failed to seed category "${name}" (${res.status}): ${await res.text()}`,
              );
            }
            const rows = (await res.json()) as Array<{ id: string }>;
            const id = rows[0]?.id;
            if (!id) throw new Error('Seeded category returned no id.');
            categoryIds.add(id);
            return { id };
          },

          async seedLibrary({
            name,
            url: targetUrl,
            domain,
            pricing = 'free',
            categories = [],
            personalNote = null,
            searchKeywords = [],
          }) {
            const res = await fetch(`${url}/rest/v1/libraries`, {
              method: 'POST',
              headers,
              body: JSON.stringify({
                user_id: userId,
                name,
                url: targetUrl,
                domain,
                pricing,
                stack: [],
                categories,
                search_keywords: searchKeywords,
                personal_note: personalNote,
                enrichment_status: 'ready',
              }),
            });
            if (!res.ok) {
              throw new Error(
                `Failed to seed library "${name}" (${res.status}): ${await res.text()}`,
              );
            }
            const rows = (await res.json()) as Array<{ id: string }>;
            const id = rows[0]?.id;
            if (!id) throw new Error('Seeded library returned no id.');
            libraryIds.add(id);
            return { id };
          },

          async seedCollection({ name, slug, isPublic = false }) {
            const res = await fetch(`${url}/rest/v1/collections`, {
              method: 'POST',
              headers,
              body: JSON.stringify({
                user_id: userId,
                name,
                slug,
                is_public: isPublic,
              }),
            });
            if (!res.ok) {
              throw new Error(
                `Failed to seed collection "${name}" (${res.status}): ${await res.text()}`,
              );
            }
            const rows = (await res.json()) as Array<{ id: string }>;
            const id = rows[0]?.id;
            if (!id) throw new Error('Seeded collection returned no id.');
            collectionIds.add(id);
            return { id };
          },

          async linkLibraryToCollection(collectionId, libraryId) {
            const res = await fetch(`${url}/rest/v1/collection_libraries`, {
              method: 'POST',
              headers,
              body: JSON.stringify({
                collection_id: collectionId,
                library_id: libraryId,
              }),
            });
            if (!res.ok) {
              throw new Error(
                `Failed to link library to collection (${res.status}): ${await res.text()}`,
              );
            }
          },

          trackCategoryName(name) {
            categoryNames.add(name.trim().toLowerCase());
          },

          trackLibraryUrl(targetUrl) {
            libraryUrls.add(targetUrl.trim());
          },

          trackCollectionSlug(slug) {
            collectionSlugs.add(slug.trim());
          },
        });
      } finally {
        const deleteHeaders = {
          apikey: key,
          Authorization: `Bearer ${key}`,
        };

        for (const id of libraryIds) {
          await fetch(
            `${url}/rest/v1/libraries?id=eq.${encodeURIComponent(id)}&user_id=eq.${encodeURIComponent(userId)}`,
            { method: 'DELETE', headers: deleteHeaders },
          ).catch(() => undefined);
        }

        if (libraryUrls.size > 0) {
          const res = await fetch(
            `${url}/rest/v1/libraries?user_id=eq.${encodeURIComponent(userId)}&select=id,url`,
            { headers: deleteHeaders },
          ).catch(() => null);
          if (res?.ok) {
            const rows = (await res.json()) as Array<{
              id: string;
              url: string;
            }>;
            for (const row of rows) {
              if (libraryUrls.has(row.url.trim())) {
                await fetch(
                  `${url}/rest/v1/libraries?id=eq.${encodeURIComponent(row.id)}&user_id=eq.${encodeURIComponent(userId)}`,
                  { method: 'DELETE', headers: deleteHeaders },
                ).catch(() => undefined);
              }
            }
          }
        }

        for (const id of collectionIds) {
          await fetch(
            `${url}/rest/v1/collections?id=eq.${encodeURIComponent(id)}&user_id=eq.${encodeURIComponent(userId)}`,
            { method: 'DELETE', headers: deleteHeaders },
          ).catch(() => undefined);
        }

        if (collectionSlugs.size > 0) {
          const res = await fetch(
            `${url}/rest/v1/collections?user_id=eq.${encodeURIComponent(userId)}&select=id,slug`,
            { headers: deleteHeaders },
          ).catch(() => null);
          if (res?.ok) {
            const rows = (await res.json()) as Array<{
              id: string;
              slug: string;
            }>;
            for (const row of rows) {
              if (collectionSlugs.has(row.slug.trim())) {
                await fetch(
                  `${url}/rest/v1/collections?id=eq.${encodeURIComponent(row.id)}&user_id=eq.${encodeURIComponent(userId)}`,
                  { method: 'DELETE', headers: deleteHeaders },
                ).catch(() => undefined);
              }
            }
          }
        }

        for (const id of categoryIds) {
          await fetch(
            `${url}/rest/v1/categories?id=eq.${encodeURIComponent(id)}&user_id=eq.${encodeURIComponent(userId)}`,
            { method: 'DELETE', headers: deleteHeaders },
          ).catch(() => undefined);
        }

        if (categoryNames.size > 0) {
          const res = await fetch(
            `${url}/rest/v1/categories?user_id=eq.${encodeURIComponent(userId)}&select=id,name`,
            { headers: deleteHeaders },
          ).catch(() => null);
          if (res?.ok) {
            const rows = (await res.json()) as Array<{
              id: string;
              name: string;
            }>;
            for (const row of rows) {
              if (categoryNames.has(row.name.trim().toLowerCase())) {
                await fetch(
                  `${url}/rest/v1/categories?id=eq.${encodeURIComponent(row.id)}&user_id=eq.${encodeURIComponent(userId)}`,
                  { method: 'DELETE', headers: deleteHeaders },
                ).catch(() => undefined);
              }
            }
          }
        }
      }
    },
    { auto: false },
  ],
});
