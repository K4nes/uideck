import { test } from '@e2e-dev/web';
import { expect } from 'e2e';

test.describe('landing to sign in', () => {
  test.beforeEach(async ({ app }) => {
    await app.open('/');
  });

  test('navigates from the landing page to the sign-in screen', async ({
    agent,
    browser,
    screen,
  }) => {
    await agent.act(
      'Click the primary "Start your deck" link in the hero section to open the sign-in screen.',
    );

    await expect(browser).toHaveURL(/\/login$/);
    await expect(
      screen.getByRole('heading', 'Welcome to UIDeck'),
    ).toBeVisible();
    await expect(
      screen.getByRole('button', 'Continue with Google'),
    ).toBeVisible();
    await expect(
      screen.getByRole('button', 'Send magic link'),
    ).toBeVisible();
    await expect(screen.getByRole('link', 'Home')).toBeVisible();
  });
});
