import { expect, unique } from 'e2e';
import { test } from './fixtures';

test.describe('vault libraries', { session: 'user' }, () => {
  test('adds a library via the Add URL modal', async ({
    agent,
    app,
    e2eData,
    screen,
  }) => {
    const stamp = Date.now();
    const targetUrl = `https://example.com/e2e-${stamp}`;
    const note = `E2E note ${stamp}`;
    e2eData.trackLibraryUrl(targetUrl);

    await app.open('/vault');
    await screen.getByRole('button', 'Add').waitFor();

    await agent.act(
      'Click the "Add" button in the top bar, enter {url} into the URL input, enter {note} into the Note input, click "Add" inside the modal, and stop once the modal closes.',
      {
        params: {
          url: unique(targetUrl),
          note: unique(note),
        },
      },
    );
    await screen.getByRole('dialog').waitFor({ state: 'hidden' });

    await expect(
      screen.getByRole('article').getByRole('heading', 'Example'),
    ).toBeVisible();
  });

  test('edits the second library details and persists across reload', async ({
    agent,
    app,
    e2eData,
    screen,
  }) => {
    const stamp = Date.now();
    const olderName = `E2E Older Lib ${stamp}`;
    const newerName = `E2E Newer Lib ${stamp}`;
    const updatedName = `E2E Edited Lib ${stamp}`;
    const updatedNote = `Updated note ${stamp}`;

    // Libraries are ordered created_at descending, so olderName is the second card shown.
    await e2eData.seedLibrary({
      name: olderName,
      url: `https://example.com/older-${stamp}`,
      domain: 'example.com',
    });
    await e2eData.seedLibrary({
      name: newerName,
      url: `https://example.com/newer-${stamp}`,
      domain: 'example.com',
    });

    await app.open('/vault');
    await screen.getByRole('heading', olderName).waitFor();

    await agent.act(
      'Open the details sheet for {oldName}, open the manage menu, choose "Edit details", change Name to {newName}, set Note to {note}, click "Save", and stop once the updated details are shown.',
      {
        params: {
          oldName: unique(olderName),
          newName: unique(updatedName),
          note: unique(updatedNote),
        },
      },
    );
    const updatedCard = screen
      .getByRole('article')
      .getByRole('heading', updatedName);
    await updatedCard.waitFor();
    await app.open('/vault');

    await expect(updatedCard).toBeVisible();
    await expect(
      screen.getByRole('article').getByRole('heading', olderName),
    ).toHaveCount(0);
    await expect(
      screen.getByRole('article').getByRole('heading', newerName),
    ).toBeVisible();
  });

  test('deletes the second library from the detail sheet and preserves the first', async ({
    agent,
    app,
    e2eData,
    screen,
  }) => {
    const stamp = Date.now();
    const olderName = `E2E Delete Lib ${stamp}`;
    const newerName = `E2E Keep Lib ${stamp}`;

    // Libraries are ordered created_at descending, so olderName is the second card shown.
    await e2eData.seedLibrary({
      name: olderName,
      url: `https://example.com/delete-${stamp}`,
      domain: 'example.com',
    });
    await e2eData.seedLibrary({
      name: newerName,
      url: `https://example.com/keep-${stamp}`,
      domain: 'example.com',
    });

    await app.open('/vault');
    await screen.getByRole('heading', olderName).waitFor();

    await agent.act(
      'Open the details sheet for {name}, open the manage menu, choose "Delete", confirm deletion in the dialog, and stop once the card is removed.',
      { params: { name: unique(olderName) } },
    );
    const olderCard = screen
      .getByRole('article')
      .getByRole('heading', olderName);
    await olderCard.waitFor({ state: 'hidden' });
    await app.open('/vault');

    await expect(olderCard).toHaveCount(0);
    await expect(
      screen.getByRole('article').getByRole('heading', newerName),
    ).toBeVisible();
  });
});
