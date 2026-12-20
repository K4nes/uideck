import { expect, unique } from 'e2e';
import { test } from './fixtures';

test.describe('vault filters and search', { session: 'user' }, () => {
  test('finds a matching library by crawled keyword in instant search', async ({
    agent,
    app,
    e2eData,
    screen,
  }) => {
    const stamp = Date.now();
    const keyword = `aurora-mesh-${stamp}`;
    const matchName = `E2E Match Lib ${stamp}`;
    const otherName = `E2E Other Lib ${stamp}`;

    await e2eData.seedLibrary({
      name: matchName,
      url: `https://example.com/match-${stamp}`,
      domain: 'example.com',
      searchKeywords: [keyword],
    });
    await e2eData.seedLibrary({
      name: otherName,
      url: `https://example.com/other-${stamp}`,
      domain: 'example.com',
      searchKeywords: [`unrelated-${stamp}`],
    });

    await app.open('/vault');
    await screen.getByRole('heading', matchName).waitFor();

    await agent.act(
      'Click the "Search" button in the top bar, type {keyword} into the search input, and stop so the matching result is visible.',
      { params: { keyword: unique(keyword) } },
    );

    const dialog = screen.getByRole('dialog');
    await expect(dialog.getByText(matchName)).toBeVisible();
    await expect(dialog.getByText(otherName)).toHaveCount(0);
  });
});
