import { expect, test } from '@playwright/test';

import { mockBilibiliSearch, WAKE_SONGS } from './fixtures/bilibili';
import { installChromeMock } from './fixtures/chrome';

test.describe('playlist search', () => {
  test.beforeEach(async ({ page }) => {
    // Run the extension UI as a normal page: provide chrome.* and Bilibili API
    // fixtures before the application scripts execute.
    await installChromeMock(page);
    await mockBilibiliSearch(page);
    await page.goto('/popup.html');

    // Store initialization (PGlite, skins, player state) happens asynchronously.
    await expect(page.getByTestId('playlist-search-input')).toBeVisible({
      timeout: 120_000,
    });
  });

  test('searching "wake" shows entries in the song list', async ({ page }) => {
    const searchInput = page.getByTestId('playlist-search-input');
    await searchInput.fill('wake');

    await page.getByTestId('playlist-search-button').click();

    const songList = page.getByTestId('song-list');
    await expect(songList).toBeVisible();

    // Entries are rendered as rows inside <SongList />. The first tbody is an
    // off-screen dummy row used for height measurement, so target the last one.
    const rows = songList.locator('tbody').last().locator('tr');
    await expect(rows).toHaveCount(WAKE_SONGS.length);

    for (const song of WAKE_SONGS) {
      await expect(
        songList.getByText(song.title, { exact: true }),
      ).toBeVisible();
      await expect(
        songList.getByText(song.author, { exact: true }),
      ).toBeVisible();
    }
  });
});
