import { test } from '@e2e-dev/web';
import { expect } from 'e2e';

interface GenerateLinkResponse {
  hashed_token?: string;
  properties?: {
    hashed_token?: string;
  };
}

async function mintMagicLinkTokenHash(): Promise<string> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceRoleKey =
    process.env.SUPABASE_SECRET_KEY?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const email = process.env.E2E_TEST_EMAIL?.trim();

  if (!supabaseUrl || !serviceRoleKey || !email) {
    throw new Error(
      'Missing NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_SECRET_KEY), or E2E_TEST_EMAIL in environment or apps/web/.env.local.',
    );
  }

  const endpoint = new URL('/auth/v1/admin/generate_link', supabaseUrl);
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ type: 'magiclink', email }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(
      `Failed to generate Supabase magic link (${response.status}): ${body.slice(0, 300)}`,
    );
  }

  const payload = (await response.json()) as GenerateLinkResponse;
  const tokenHash = payload.hashed_token ?? payload.properties?.hashed_token;
  if (!tokenHash) {
    throw new Error('Supabase generate_link response did not include hashed_token.');
  }

  return tokenHash;
}

test.setup(
  'authenticate as e2e test user',
  { sessions: ['user'] },
  async ({ app, browser, screen, session }) => {
    const tokenHash = await mintMagicLinkTokenHash();
    const callbackPath = `/auth/callback?token_hash=${encodeURIComponent(tokenHash)}&type=magiclink&next=/vault`;

    await app.open(callbackPath);

    await expect(browser).toHaveURL(/\/vault$/);
    await expect(screen.getByRole('button', 'Add')).toBeVisible();
    await session.save('user');
  },
);
