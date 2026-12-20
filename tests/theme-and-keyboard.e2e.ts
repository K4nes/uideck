import { expect } from 'e2e';
import { test } from './fixtures';

test.describe('theme and keyboard navigation', { session: 'user' }, () => {
  test('applies stored light theme before DOMContentLoaded on reload', async ({
    agent,
    app,
    browser,
    screen,
  }) => {
    await browser.addInitScript(() => {
      const state = {
        atDomContentLoaded: null as string | null,
        metaAtDomContentLoaded: null as string | null,
      };
      document.addEventListener('DOMContentLoaded', () => {
        state.atDomContentLoaded = document.documentElement.dataset.theme ?? null;
        state.metaAtDomContentLoaded =
          document
            .querySelector('meta[name="color-scheme"]')
            ?.getAttribute('content') ?? null;
      });
      (
        window as unknown as { __themeInitCheck?: typeof state }
      ).__themeInitCheck = state;
    });

    await app.open('/vault');
    await screen.getByRole('button', 'Add').waitFor();

    await agent.act(
      'Open the "Account menu" popover and select "Light" in the theme switcher.',
    );
    await screen.getByRole('radio', 'Light', { checked: true }).waitFor();

    await browser.reload();
    await screen.getByRole('button', 'Add').waitFor();

    const snapshot = await browser.evaluate(() => ({
      atDomContentLoaded:
        (
          window as unknown as {
            __themeInitCheck?: { atDomContentLoaded: string | null };
          }
        ).__themeInitCheck?.atDomContentLoaded ?? null,
      metaAtDomContentLoaded:
        (
          window as unknown as {
            __themeInitCheck?: { metaAtDomContentLoaded: string | null };
          }
        ).__themeInitCheck?.metaAtDomContentLoaded ?? null,
      currentTheme: document.documentElement.dataset.theme ?? null,
      htmlBg: getComputedStyle(document.documentElement).backgroundColor,
    }));

    expect(snapshot).toEqual({
      atDomContentLoaded: 'light',
      metaAtDomContentLoaded: 'light',
      currentTheme: 'light',
      htmlBg: 'rgb(255, 255, 255)',
    });
  });

  test('opens instant search with Ctrl+K and opens the matching library with Enter', async ({
    app,
    browser,
    e2eData,
    screen,
  }) => {
    const stamp = Date.now();
    const keyword = `kbd-enter-${stamp}`;
    const libName = `E2E Kbd Lib ${stamp}`;

    await e2eData.seedLibrary({
      name: libName,
      url: `https://example.com/kbd-${stamp}`,
      domain: 'example.com',
      searchKeywords: [keyword],
    });

    await app.open('/vault');
    await screen.getByRole('heading', libName).waitFor();

    await browser.keyboard.press('Control+k');
    const searchInput = screen.getByPlaceholder('Search libraries, components, notes…');
    await searchInput.waitFor();
    await searchInput.fill(keyword);
    await screen.getByRole('dialog').getByText(libName).waitFor();
    await browser.keyboard.press('Enter');

    await expect(
      screen.getByRole('dialog').getByRole('heading', libName),
    ).toBeVisible();
  });

  test('closes instant search dialog with Escape', async ({
    app,
    browser,
    screen,
  }) => {
    await app.open('/vault');
    await screen.getByRole('button', 'Add').waitFor();

    await browser.keyboard.press('Control+k');
    const dialog = screen.getByRole('dialog');
    await dialog.waitFor();
    await browser.keyboard.press('Escape');

    await expect(dialog).toHaveCount(0);
  });

  test('renders vault cleanly at tablet width without horizontal overflow', async ({
    app,
    browser,
    screen,
  }) => {
    await browser.setViewport({ width: 768, height: 1024 });
    await app.open('/vault');
    await screen.getByRole('button', 'Add').waitFor();

    const overflow = await browser.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));

    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth);
  });
});

test.describe('login light theme', () => {
  test('renders the login screen in light mode when light theme is stored', async ({
    app,
    browser,
  }) => {
    await browser.addInitScript(() => {
      try {
        window.localStorage.setItem('uideck:theme', 'light');
      } catch {
        // ignore
      }
    });

    await app.open('/login');

    const snapshot = await browser.evaluate(() => ({
      theme: document.documentElement.dataset.theme ?? null,
      htmlBg: getComputedStyle(document.documentElement).backgroundColor,
      mainBg: document.querySelector('main')
        ? getComputedStyle(document.querySelector('main')!).backgroundColor
        : null,
    }));

    expect(snapshot).toEqual({
      theme: 'light',
      htmlBg: 'rgb(255, 255, 255)',
      mainBg: 'rgb(245, 245, 247)',
    });
  });
});
