# Testing

NoxPlayer uses [Playwright](https://playwright.dev/) for end-to-end (E2E)
tests. Tests drive the real React UI in Chromium, with browser-extension APIs
and Bilibili requests mocked so runs are deterministic and offline-friendly.

The first test covers the search flow:

1. Type `wake` into the search box from
   `src/components/Playlists/PlaylistsHeader/Search.tsx`.
2. Click the search icon.
3. Expect the returned songs to be rendered as rows inside
   `src/components/Playlist/SongList/SongList.tsx`.

## Quick start

```bash
yarn
yarn test:e2e:install   # downloads the Chromium build used by Playwright
yarn test:e2e
```

On a fresh Linux machine the Chromium system libraries may be missing. Install
them once with:

```bash
yarn playwright install --with-deps chromium
# if sudo is required:
sudo env "PATH=$PATH" node "$(yarn bin playwright)" install-deps chromium
```

## Running tests

| Command                                     | What it does                                            |
| ------------------------------------------- | ------------------------------------------------------- |
| `yarn test:e2e`                             | Runs all tests headlessly.                              |
| `yarn test:e2e --ui`                        | Opens Playwright's interactive UI mode.                 |
| `yarn test:e2e --headed`                    | Runs with a visible browser.                            |
| `yarn test:e2e --debug`                     | Runs with Playwright Inspector and pauses on each step. |
| `yarn test:e2e e2e/playlist-search.spec.ts` | Runs only the search spec.                              |
| `yarn test:e2e -g "wake"`                   | Runs tests whose title matches `wake`.                  |
| `yarn playwright show-report`               | Opens the last HTML report.                             |

By default `playwright.config.ts` starts Vite on
`http://localhost:3003` before the tests. Set `PLAYWRIGHT_PORT` to change the
port, or `PLAYWRIGHT_BASE_URL` to run against an already-running server:

```bash
yarn start --port 3003
PLAYWRIGHT_BASE_URL=http://localhost:3003 yarn test:e2e
```

## Test layout

```text
playwright.config.ts        Playwright + Vite dev-server configuration
e2e/
  playlist-search.spec.ts   First test: search "wake" -> results in SongList
  fixtures/
    chrome.ts               In-memory chrome.* API mock for browser runs
    bilibili.ts             Deterministic Bilibili search API fixtures
```

### `e2e/fixtures/chrome.ts`

The extension normally runs with `chrome.storage`, `chrome.cookies`,
`chrome.runtime`, etc. available. Playwright loads `popup.html` as a regular
web page, so this fixture installs a minimal `chrome` object via
`page.addInitScript` before any app script runs.

- `chrome.storage.local` is backed by `localStorage`, so state survives
  reloads inside a test.
- Cookie, identity, search and tab APIs are no-ops.
- `chrome.runtime.getManifest()` reports version `0.0.0.0`.
- `chrome.runtime.getURL()` resolves relative to the page origin.

Call `installChromeMock(page)` before `page.goto()`.

### `e2e/fixtures/bilibili.ts`

Searching calls `searchBiliURLs`, which resolves WBI keys from
`/x/web-interface/nav` and then queries
`/x/web-interface/wbi/search/all/v2`. `mockBilibiliSearch(page)` fulfills both
requests locally and also stubs the remote regex-extractor JSON fetched during
boot. A catch-all route aborts every other external request, so the suite never
depends on network access or third-party availability.

`WAKE_SONGS` is the deterministic result set. Add or change songs there; the
test asserts against the same fixture, so nothing depends on the real
Bilibili API.

## Writing a new test

A typical spec for this app looks like this:

```ts
import { expect, test } from '@playwright/test';

import { mockBilibiliSearch } from './fixtures/bilibili';
import { installChromeMock } from './fixtures/chrome';

test('my feature', async ({ page }) => {
  await installChromeMock(page);
  await mockBilibiliSearch(page);
  await page.goto('/popup.html');

  // App initialization (PGlite migrations, skins, player store) is async.
  await expect(page.getByTestId('playlist-search-input')).toBeVisible({
    timeout: 120_000,
  });

  // ...interact and assert...
});
```

Guidelines:

- Always install the Chrome mock and the API fixtures **before** `goto()`.
- Wait for a real piece of UI (for example `playlist-search-input`) instead of
  using arbitrary sleeps. The first render can take several seconds because
  PGlite runs migrations.
- Prefer user-facing selectors (`getByRole`, `getByLabel`, `getByText`) when
  available. Stable test ids currently include:
  - `playlist-search-input`
  - `playlist-search-button`
  - `song-list`
- Scope song assertions to `song-list`. `<SongList />` renders the
  height-measurement row in a separate `<tbody>`; use
  `songList.locator('tbody').last()` when counting actual song rows.
- Do not let tests call the real Bilibili/YouTube/GitHub APIs. Mock them with
  `page.route()` as in `fixtures/bilibili.ts`.
- Keep one behavior per test and use `test.beforeEach` only for setup that is
  genuinely shared.

## Continuous integration

The Playwright dependency is a dev dependency. A CI job needs:

```bash
yarn
yarn test:e2e:install
yarn test:e2e
```

Playwright starts Vite itself, so no separate server step is required. On CI,
`playwright.config.ts` enables retries and stores traces/screenshots/videos
under `test-results/`; `playwright-report/` contains the HTML report. Both are
git-ignored.

## App changes that make E2E possible

These small changes are intentional and keep the app testable outside an
extension environment:

- `vite.config.ts`
  - Keeps `stream/promises` aliases before the generic `stream` alias.
  - Excludes `@electric-sql/pglite` from dependency pre-bundling so its wasm
    and data files are served correctly in dev.
- `src/utils/base64.ts`
  - Re-exports `base64-js` explicitly. Vite's dev optimizer exposes that
    CommonJS package as a default export only.
- `src/utils/ffmpeg/ffmpeg.ts`
  - Loads the FFmpeg core lazily on first use instead of at module import, so
    the UI does not wait for a large wasm download during boot.

If any of these are changed, run `yarn test:e2e` to confirm the app still
boots in Playwright.
