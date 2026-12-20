import { expect } from 'e2e';
import { test } from './fixtures';

test.describe('public collection shelf', () => {
  test('renders a public collection without leaking personal notes', async ({
    app,
    e2eData,
    screen,
  }) => {
    const stamp = Date.now();
    const privateNote = `TOP-SECRET-NOTE-${stamp}`;
    const libraryName = `E2E Public Lib ${stamp}`;
    const collectionName = `E2E Public Shelf ${stamp}`;
    const slug = `e2e-public-shelf-${stamp}`;

    const username = await e2eData.getUsername();
    const collection = await e2eData.seedCollection({
      name: collectionName,
      slug,
      isPublic: true,
    });
    const library = await e2eData.seedLibrary({
      name: libraryName,
      url: `https://example.com/public-${stamp}`,
      domain: 'example.com',
      personalNote: privateNote,
    });
    await e2eData.linkLibraryToCollection(collection.id, library.id);

    await app.open(`/u/${encodeURIComponent(username)}/${encodeURIComponent(slug)}`);

    await expect(screen.getByRole('heading', collectionName)).toBeVisible();
    await expect(screen.getByText(`@${username}`)).toBeVisible();
    await expect(
      screen.getByRole('article').getByRole('heading', libraryName),
    ).toBeVisible();
    await expect(screen.getByText(privateNote)).toHaveCount(0);
    await expect(
      screen.getByRole('link', 'Save to UIDeck'),
    ).toBeVisible();
  });

  test('shows not found for a private collection', async ({
    app,
    e2eData,
    screen,
  }) => {
    const stamp = Date.now();
    const slug = `e2e-private-shelf-${stamp}`;

    const username = await e2eData.getUsername();
    await e2eData.seedCollection({
      name: `E2E Private Shelf ${stamp}`,
      slug,
      isPublic: false,
    });

    await app.open(`/u/${encodeURIComponent(username)}/${encodeURIComponent(slug)}`);

    await expect(
      screen.getByRole('heading', 'Collection not found'),
    ).toBeVisible();
    await expect(screen.getByRole('link', 'Back to UIDeck')).toBeVisible();
  });
});
