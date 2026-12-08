import type { Page } from '@playwright/test';

export interface SearchSongFixture {
  bvid: string;
  title: string;
  author: string;
  mid: number;
  pic: string;
  duration: string;
}

export const WAKE_SONGS: SearchSongFixture[] = [
  {
    bvid: 'BV1xx411c7mD',
    title: 'Wake',
    author: 'Nox',
    mid: 10001,
    pic: '//i0.hdslb.com/bfs/archive/wake-cover.jpg',
    duration: '03:21',
  },
  {
    bvid: 'BV1yy411c7mE',
    title: 'Wake Me Up',
    author: 'Nox Fan Club',
    mid: 10002,
    pic: '//i0.hdslb.com/bfs/archive/wake-me-up-cover.jpg',
    duration: '04:07',
  },
];

const NAV_RESPONSE = {
  code: 0,
  data: {
    wbi_img: {
      img_url:
        'https://i0.hdslb.com/bfs/wbi/7cd084941338484aae1ad9425b84077b.png',
      sub_url:
        'https://i0.hdslb.com/bfs/wbi/4932caff0ff746eab6f01bf08b70ac45.png',
    },
  },
};

const CORS_HEADERS = {
  'access-control-allow-origin': '*',
  'content-type': 'application/json',
};

/**
 * Intercepts the Bilibili search flow used by
 * src/components/Playlists/PlaylistsHeader/Search.tsx.
 *
 * `searchBiliURLs` first resolves WBI keys from `/x/web-interface/nav`, then
 * queries the signed `/x/web-interface/wbi/search/all/v2` endpoint. Both are
 * fulfilled locally so the test is deterministic and does not depend on the
 * network or a live Bilibili account.
 */
export async function mockBilibiliSearch(
  page: Page,
  songs: SearchSongFixture[] = WAKE_SONGS,
) {
  // Keep tests hermetic: block every external request. Routes registered below
  // are evaluated before this catch-all (Playwright checks routes in reverse
  // registration order), so only the mocked Bilibili/GitHub calls get through.
  await page.route('**/*', async (route) => {
    const { hostname } = new URL(route.request().url());
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      await route.fallback();
      return;
    }
    await route.abort();
  });

  // The app fetches a remote regex extractor list while booting. Keep boot
  // hermetic; ChromeStorageAPI falls back to the bundled JSON when it is empty.
  await page.route('https://raw.githubusercontent.com/**', async (route) => {
    await route.fulfill({
      status: 200,
      headers: CORS_HEADERS,
      body: '[]',
    });
  });

  await page.route('**/x/web-interface/nav', async (route) => {
    await route.fulfill({
      status: 200,
      headers: CORS_HEADERS,
      body: JSON.stringify(NAV_RESPONSE),
    });
  });

  await page.route('**/x/web-interface/wbi/search/all/v2**', async (route) => {
    const searchResponse = {
      code: 0,
      data: {
        numResults: songs.length,
        pagesize: 20,
        result: [
          {
            result_type: 'video',
            data: songs,
          },
        ],
      },
    };

    await route.fulfill({
      status: 200,
      headers: CORS_HEADERS,
      body: JSON.stringify(searchResponse),
    });
  });
}
