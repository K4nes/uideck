import { expect } from 'e2e';
import { test } from './fixtures';

interface LayoutAuditResult {
  scrollWidth: number;
  innerWidth: number;
  headerScrollWidth: number | null;
  headerClientWidth: number | null;
  clippedHeaderControls: string[];
  brandWordmarkWidth: number | null;
}

const AUDIT_LAYOUT_SCRIPT = () => {
  const header = document.querySelector('header');
  const innerWidth = window.innerWidth;
  const scrollWidth = document.documentElement.scrollWidth;

  const clippedHeaderControls: string[] = [];
  if (header) {
    const controls = header.querySelectorAll('a, button');
    for (const el of controls) {
      const style = getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') continue;
      if (el.getAttribute('aria-hidden') === 'true') continue;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      if (rect.right > innerWidth + 1 || rect.left < -1) {
        const label =
          el.getAttribute('aria-label') ||
          el.textContent?.trim() ||
          el.tagName.toLowerCase();
        clippedHeaderControls.push(
          `${label} (left=${Math.round(rect.left)}, right=${Math.round(rect.right)}, vw=${innerWidth})`,
        );
      }
    }
  }

  const wordmark = header?.querySelector('a[aria-label="UIDeck"] span') ?? null;
  const brandWordmarkWidth = wordmark
    ? Math.round(wordmark.getBoundingClientRect().width)
    : null;

  return {
    scrollWidth,
    innerWidth,
    headerScrollWidth: header ? header.scrollWidth : null,
    headerClientWidth: header ? header.clientWidth : null,
    clippedHeaderControls,
    brandWordmarkWidth,
  } satisfies LayoutAuditResult;
};

test.describe('responsive layout', () => {
  test.describe('authenticated surfaces', { session: 'user' }, () => {
    for (const viewport of [
      { width: 321, height: 740, expectWordmarkVisible: false },
      { width: 360, height: 800, expectWordmarkVisible: false },
      { width: 420, height: 800, expectWordmarkVisible: true },
      { width: 640, height: 800, expectWordmarkVisible: true },
    ]) {
      test(`renders vault header and cards cleanly at ${viewport.width}px`, async ({
        app,
        browser,
        screen,
      }) => {
        await browser.setViewport({
          width: viewport.width,
          height: viewport.height,
        });
        await app.open('/vault');
        await screen.getByRole('button', 'Add').waitFor();

        const audit = await browser.evaluate(AUDIT_LAYOUT_SCRIPT);

        expect(audit.scrollWidth).toBeLessThanOrEqual(audit.innerWidth);
        expect(audit.clippedHeaderControls).toEqual([]);
        expect(audit.headerScrollWidth).not.toBeNull();
        expect(audit.headerScrollWidth!).toBeLessThanOrEqual(
          audit.headerClientWidth!,
        );
        if (viewport.expectWordmarkVisible) {
          expect(audit.brandWordmarkWidth!).toBeGreaterThan(20);
        } else {
          expect(audit.brandWordmarkWidth!).toBeLessThanOrEqual(1);
        }
      });
    }

    test('keeps category tabs scrollable without pushing the plus button off-screen at 321px', async ({
      app,
      browser,
      e2eData,
      screen,
    }) => {
      const stamp = Date.now();
      for (let i = 1; i <= 7; i += 1) {
        await e2eData.seedCategory({ name: `Resp Cat ${i} ${stamp}` });
      }

      await browser.setViewport({ width: 321, height: 740 });
      await app.open('/vault');
      await screen.getByRole('button', 'New category').waitFor();

      const metrics = await browser.evaluate(() => {
        const plus = document.querySelector('button[aria-label="New category"]');
        const plusRect = plus?.getBoundingClientRect() ?? null;
        return {
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
          plusRight: plusRect ? Math.round(plusRect.right) : null,
          plusLeft: plusRect ? Math.round(plusRect.left) : null,
        };
      });

      expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.innerWidth);
      expect(metrics.plusLeft).not.toBeNull();
      expect(metrics.plusLeft!).toBeGreaterThanOrEqual(0);
      expect(metrics.plusRight!).toBeLessThanOrEqual(metrics.innerWidth + 1);
    });

    test('fits the library detail sheet cleanly at 321px', async ({
      app,
      browser,
      e2eData,
      screen,
    }) => {
      const stamp = Date.now();
      const libraryName = `Responsive Very Long Library Name ${stamp}`;
      await e2eData.seedLibrary({
        name: libraryName,
        url: `https://example.com/resp-${stamp}`,
        domain: 'example.com',
        personalNote: 'Testing narrow mobile detail sheet layout.',
      });

      await browser.setViewport({ width: 321, height: 740 });
      await app.open('/vault');
      await screen
        .getByRole('button', `Open details for ${libraryName}`)
        .tap();
      await screen.getByRole('dialog').waitFor();

      const dialogMetrics = await browser.evaluate(() => {
        const dialog = document.querySelector('[role="dialog"]');
        const rect = dialog?.getBoundingClientRect() ?? null;
        return {
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
          dialogLeft: rect ? Math.round(rect.left) : null,
          dialogRight: rect ? Math.round(rect.right) : null,
          dialogScrollWidth: dialog ? dialog.scrollWidth : null,
          dialogClientWidth: dialog ? dialog.clientWidth : null,
        };
      });

      expect(dialogMetrics.scrollWidth).toBeLessThanOrEqual(
        dialogMetrics.innerWidth,
      );
      expect(dialogMetrics.dialogLeft!).toBeGreaterThanOrEqual(0);
      expect(dialogMetrics.dialogRight!).toBeLessThanOrEqual(
        dialogMetrics.innerWidth + 1,
      );
      expect(dialogMetrics.dialogScrollWidth!).toBeLessThanOrEqual(
        dialogMetrics.dialogClientWidth! + 1,
      );
    });

    test('renders collections shelf cleanly at 321px', async ({
      app,
      browser,
      e2eData,
      screen,
    }) => {
      const stamp = Date.now();
      const collectionName = `Responsive Shelf ${stamp}`;
      await e2eData.seedCollection({
        name: collectionName,
        slug: `resp-shelf-${stamp}`,
        isPublic: true,
      });

      await browser.setViewport({ width: 321, height: 740 });
      await app.open('/vault/collections');
      await screen.getByRole('heading', 'Collections').waitFor();

      const audit = await browser.evaluate(AUDIT_LAYOUT_SCRIPT);

      expect(audit.scrollWidth).toBeLessThanOrEqual(audit.innerWidth);
      expect(audit.clippedHeaderControls).toEqual([]);
    });

    test('renders collection detail cleanly at 321px', async ({
      app,
      browser,
      e2eData,
      screen,
    }) => {
      const stamp = Date.now();
      const slug = `resp-col-${stamp}`;
      const collectionName = `Responsive Collection With Long Title ${stamp}`;
      const libraryName = `Responsive Collection Lib ${stamp}`;
      const collection = await e2eData.seedCollection({
        name: collectionName,
        slug,
        isPublic: true,
      });
      const library = await e2eData.seedLibrary({
        name: libraryName,
        url: `https://example.com/resp-col-${stamp}`,
        domain: 'example.com',
      });
      await e2eData.linkLibraryToCollection(collection.id, library.id);

      await browser.setViewport({ width: 321, height: 740 });
      await app.open(`/vault/collections/${encodeURIComponent(slug)}`);
      await screen.getByRole('heading', collectionName).waitFor();

      const audit = await browser.evaluate(AUDIT_LAYOUT_SCRIPT);

      expect(audit.scrollWidth).toBeLessThanOrEqual(audit.innerWidth);
      expect(audit.clippedHeaderControls).toEqual([]);
    });
  });

  test.describe('public surfaces', () => {
    test('renders landing header and scrolled sticky CTA cleanly at 321px', async ({
      app,
      browser,
      screen,
    }) => {
      await browser.setViewport({ width: 321, height: 740 });
      await app.open('/');
      await screen.getByRole('heading', { level: 1 }).waitFor();

      await browser.evaluate(() => {
        window.scrollTo(0, 900);
      });
      await screen
        .getByRole('banner')
        .getByRole('link', 'Start your deck')
        .waitFor();

      const audit = await browser.evaluate(() => {
        const header = document.querySelector('header');
        const innerWidth = window.innerWidth;
        const scrollWidth = document.documentElement.scrollWidth;
        const clippedHeaderControls: string[] = [];
        if (header) {
          for (const el of header.querySelectorAll('a, button')) {
            const style = getComputedStyle(el);
            if (style.display === 'none' || style.visibility === 'hidden') {
              continue;
            }
            if (el.getAttribute('aria-hidden') === 'true') continue;
            const rect = el.getBoundingClientRect();
            if (rect.width === 0 || rect.height === 0) continue;
            if (rect.right > innerWidth + 1 || rect.left < -1) {
              clippedHeaderControls.push(
                `${el.textContent?.trim() || el.tagName} (right=${Math.round(rect.right)}, vw=${innerWidth})`,
              );
            }
          }
        }
        return { scrollWidth, innerWidth, clippedHeaderControls };
      });

      expect(audit.scrollWidth).toBeLessThanOrEqual(audit.innerWidth);
      expect(audit.clippedHeaderControls).toEqual([]);
    });

    test('renders landing feature stages without horizontal overflow at 321px', async ({
      app,
      browser,
      screen,
    }) => {
      await browser.setViewport({ width: 321, height: 740 });
      await app.open('/');

      // Below lg the feature showcase stacks vertically, so no tab click is needed.
      for (const heading of [
        '1-Click Homepage Capture',
        'Categories & Notes',
        'Visual Collections',
        'Shareable Public Shelves',
      ]) {
        await screen.getByRole('heading', { name: heading }).waitFor();
      }
      await screen.getByText('uideck.app/u/kanes/saas-starter').waitFor();

      const metrics = await browser.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));

      expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.innerWidth);
    });

    test('renders login screen cleanly at 321px', async ({
      app,
      browser,
      screen,
    }) => {
      await browser.setViewport({ width: 321, height: 740 });
      await app.open('/login');
      await screen.getByRole('button', 'Continue with Google').waitFor();

      const metrics = await browser.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));

      expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.innerWidth);
    });

    test('renders public collection shelf cleanly at 321px', async ({
      app,
      browser,
      e2eData,
      screen,
    }) => {
      const stamp = Date.now();
      const slug = `resp-public-${stamp}`;
      const collectionName = `Resp Public Shelf ${stamp}`;
      const username = await e2eData.getUsername();
      const collection = await e2eData.seedCollection({
        name: collectionName,
        slug,
        isPublic: true,
      });
      const library = await e2eData.seedLibrary({
        name: `Resp Public Lib ${stamp}`,
        url: `https://example.com/resp-public-${stamp}`,
        domain: 'example.com',
      });
      await e2eData.linkLibraryToCollection(collection.id, library.id);

      await browser.setViewport({ width: 321, height: 740 });
      await app.open(
        `/u/${encodeURIComponent(username)}/${encodeURIComponent(slug)}`,
      );
      await screen.getByRole('heading', collectionName).waitFor();

      const audit = await browser.evaluate(AUDIT_LAYOUT_SCRIPT);

      expect(audit.scrollWidth).toBeLessThanOrEqual(audit.innerWidth);
      expect(audit.clippedHeaderControls).toEqual([]);
    });
  });
});
