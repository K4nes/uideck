import { expect, unique } from 'e2e';
import { test } from './fixtures';

test.describe('vault categories', { session: 'user' }, () => {
  test('creates a custom category that persists across reload', async ({
    agent,
    app,
    e2eData,
    screen,
  }) => {
    const categoryName = `E2E Cat ${Date.now()}`;
    e2eData.trackCategoryName(categoryName);

    const categoryTab = screen.getByRole(
      'tab',
      new RegExp(`^${categoryName}\\b`),
    );

    await app.open('/vault');
    await agent.act(
      'Click the "New category" button next to the category tabs, enter {name} into the "Category name" input, click "Create", and stop once the new category tab appears.',
      { params: { name: unique(categoryName) } },
    );
    await categoryTab.waitFor();
    await app.open('/vault');

    await expect(categoryTab).toBeVisible();
  });

  test('pins a newly created category when six already exist without leaving All', async ({
    agent,
    app,
    e2eData,
    screen,
  }) => {
    const stamp = Date.now();
    const libraryName = `E2E Stay Lib ${stamp}`;
    const createdName = `ZZZ Pin ${stamp}`;

    for (let i = 1; i <= 6; i += 1) {
      await e2eData.seedCategory({ name: `E2E Slot ${i} ${stamp}` });
    }
    await e2eData.seedLibrary({
      name: libraryName,
      url: `https://example.com/stay-${stamp}`,
      domain: 'example.com',
      pricing: 'free',
    });
    e2eData.trackCategoryName(createdName);

    const categoryTab = screen.getByRole(
      'tab',
      new RegExp(`^${createdName}\\b`),
    );

    await app.open('/vault');
    await screen.getByRole('heading', libraryName).waitFor();

    await agent.act(
      'Click the "New category" button next to the category tabs, enter {name} into the "Category name" input, click "Create", and stop once the new category tab appears.',
      { params: { name: unique(createdName) } },
    );

    await expect(screen.getByRole('tab', /^All\b/)).toBeSelected();
    await expect(categoryTab).toBeVisible();
    await expect(categoryTab).not.toBeSelected();
    await expect(screen.getByRole('heading', libraryName)).toBeVisible();
  });

  test('renames the second category inline and leaves the first unchanged', async ({
    agent,
    app,
    e2eData,
    screen,
  }) => {
    const stamp = Date.now();
    const firstName = `E2E First ${stamp}`;
    const secondName = `E2E Second ${stamp}`;
    const renamedName = `E2E Renamed ${stamp}`;

    // Categories are ordered created_at ascending, so secondName is shown second.
    await e2eData.seedCategory({ name: firstName });
    await e2eData.seedCategory({ name: secondName });
    e2eData.trackCategoryName(renamedName);

    await app.open('/vault');
    await screen.getByRole('tab', new RegExp(`^${secondName}\\b`)).waitFor();

    await agent.act(
      'Open the "New category" popover, rename the category {oldName} to {newName}, confirm the rename, close the popover, and stop.',
      {
        params: {
          oldName: unique(secondName),
          newName: unique(renamedName),
        },
      },
    );
    await screen.getByRole('tab', new RegExp(`^${renamedName}\\b`)).waitFor();
    await app.open('/vault');

    await expect(
      screen.getByRole('tab', new RegExp(`^${renamedName}\\b`)),
    ).toBeVisible();
    await expect(
      screen.getByRole('tab', new RegExp(`^${secondName}\\b`)),
    ).toHaveCount(0);
    await expect(
      screen.getByRole('tab', new RegExp(`^${firstName}\\b`)),
    ).toBeVisible();
  });

  test('deletes the second category without deleting its assigned library', async ({
    agent,
    app,
    e2eData,
    screen,
  }) => {
    const stamp = Date.now();
    const firstName = `E2E KeepCat ${stamp}`;
    const secondName = `E2E DropCat ${stamp}`;
    const libraryName = `E2E Linked Lib ${stamp}`;

    await e2eData.seedCategory({ name: firstName });
    await e2eData.seedCategory({ name: secondName });
    await e2eData.seedLibrary({
      name: libraryName,
      url: `https://example.com/linked-${stamp}`,
      domain: 'example.com',
      pricing: 'free',
      categories: [secondName],
    });

    await app.open('/vault');
    await screen.getByRole('tab', new RegExp(`^${secondName}\\b`)).waitFor();

    await agent.act(
      'Open the "New category" popover, click delete for the category {name}, confirm deletion in the dialog, and stop once it is removed.',
      { params: { name: unique(secondName) } },
    );
    await screen
      .getByRole('tab', new RegExp(`^${secondName}\\b`))
      .waitFor({ state: 'hidden' });
    await app.open('/vault');

    await expect(
      screen.getByRole('tab', new RegExp(`^${secondName}\\b`)),
    ).toHaveCount(0);
    await expect(
      screen.getByRole('tab', new RegExp(`^${firstName}\\b`)),
    ).toBeVisible();
    await expect(screen.getByRole('heading', libraryName)).toBeVisible();
  });

  test('assigns a category from the detail sheet Categories popover', async ({
    agent,
    app,
    browser,
    e2eData,
    screen,
  }) => {
    const stamp = Date.now();
    const firstName = `E2E CatA ${stamp}`;
    const secondName = `E2E CatB ${stamp}`;
    const libraryName = `E2E Popover Lib ${stamp}`;

    await e2eData.seedCategory({ name: firstName });
    await e2eData.seedCategory({ name: secondName });
    await e2eData.seedLibrary({
      name: libraryName,
      url: `https://example.com/popover-${stamp}`,
      domain: 'example.com',
      pricing: 'free',
    });

    await app.open('/vault');
    await screen.getByRole('heading', libraryName).waitFor();

    await Promise.all([
      browser.waitForResponse({ method: 'PATCH', url: '**/api/libraries/**' }),
      agent.act(
        'Open the detail sheet for {library}, click the "Categories" value showing "None", select the category {category} in the popover, close the popover, close the detail sheet, and stop.',
        {
          params: {
            library: unique(libraryName),
            category: unique(secondName),
          },
        },
      ),
    ]);
    await app.open('/vault');

    await screen.getByRole('tab', new RegExp(`^${secondName}\\b`)).tap();
    await expect(screen.getByRole('heading', libraryName)).toBeVisible();
  });
});
