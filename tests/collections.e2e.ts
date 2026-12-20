import { expect, unique } from 'e2e';
import { test } from './fixtures';

test.describe('collections', { session: 'user' }, () => {
  test('creates a public collection that persists across reload', async ({
    agent,
    app,
    browser,
    e2eData,
    screen,
  }) => {
    const stamp = Date.now();
    const name = `E2E Public ${stamp}`;
    const slug = `e2e-public-${stamp}`;
    e2eData.trackCollectionSlug(slug);

    await app.open('/vault/collections');
    await screen.getByRole('button', 'New Collection').waitFor();

    await agent.act(
      'Click "New Collection", enter {name} into "Collection name", select "Public" under Visibility, click "Create", and stop once the new collection page opens.',
      { params: { name: unique(name) } },
    );
    await screen.getByRole('heading', name).waitFor();
    await app.open(`/vault/collections/${slug}`);

    await expect(browser).toHaveURL(new RegExp(`/vault/collections/${slug}$`));
    await expect(screen.getByRole('heading', name)).toBeVisible();
    await expect(screen.getByRole('button', 'Copy link')).toBeVisible();
  });

  test('renames a collection and updates its slug', async ({
    agent,
    app,
    browser,
    e2eData,
    screen,
  }) => {
    const stamp = Date.now();
    const oldName = `E2E Old Col ${stamp}`;
    const oldSlug = `e2e-old-col-${stamp}`;
    const newName = `E2E New Col ${stamp}`;
    const newSlug = `e2e-new-col-${stamp}`;

    await e2eData.seedCollection({ name: oldName, slug: oldSlug });
    e2eData.trackCollectionSlug(newSlug);

    await app.open(`/vault/collections/${oldSlug}`);
    await screen.getByRole('heading', oldName).waitFor();

    await agent.act(
      'Open the "Collection actions" menu, choose "Rename", change "Collection name" to {newName}, click "Save", and stop once the updated collection title appears.',
      { params: { newName: unique(newName) } },
    );

    await expect(screen.getByRole('heading', newName)).toBeVisible();
    await expect(browser).toHaveURL(
      new RegExp(`/vault/collections/${newSlug}$`),
    );
  });

  test('deletes the second collection and preserves the first', async ({
    agent,
    app,
    e2eData,
    screen,
  }) => {
    const stamp = Date.now();
    const olderName = `E2E Drop Col ${stamp}`;
    const olderSlug = `e2e-drop-col-${stamp}`;
    const newerName = `E2E Keep Col ${stamp}`;
    const newerSlug = `e2e-keep-col-${stamp}`;

    // Collections are ordered created_at descending, so olderName is the second tile shown.
    await e2eData.seedCollection({ name: olderName, slug: olderSlug });
    await e2eData.seedCollection({ name: newerName, slug: newerSlug });

    await app.open('/vault/collections');
    await screen.getByRole('link', new RegExp(olderName)).waitFor();

    await agent.act(
      'Open the collection {name}, open the "Collection actions" menu, choose "Delete collection", confirm deletion in the dialog, and stop once back on Collections.',
      { params: { name: unique(olderName) } },
    );
    await screen.getByRole('heading', 'Collections').waitFor();
    await app.open('/vault/collections');

    await expect(
      screen.getByRole('link', new RegExp(olderName)),
    ).toHaveCount(0);
    await expect(
      screen.getByRole('link', new RegExp(newerName)),
    ).toBeVisible();
  });
});
