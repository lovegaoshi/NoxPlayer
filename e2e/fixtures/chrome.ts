import type { Page } from '@playwright/test';

/**
 * Installs a minimal, in-memory implementation of the browser-extension
 * `chrome.*` APIs that NoxPlayer touches while booting.
 *
 * The app is normally loaded as an unpacked extension, so `chrome` is always
 * present. Playwright runs it as a regular web page, therefore we provide just
 * enough of the API surface for the UI to render. Data is kept in localStorage
 * so it survives a page reload within the same browser context.
 */
export async function installChromeMock(page: Page) {
  await page.addInitScript(() => {
    const STORAGE_KEY = '__nox_playwright_chrome_storage__';

    const read = (): Record<string, unknown> => {
      try {
        return JSON.parse(
          globalThis.localStorage.getItem(STORAGE_KEY) ?? '{}',
        ) as Record<string, unknown>;
      } catch {
        return {};
      }
    };

    const write = (value: Record<string, unknown>) => {
      globalThis.localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
    };

    const callbackOrPromise = <T>(
      callback: ((value: T) => void) | undefined,
      value: T,
    ) => {
      if (typeof callback === 'function') {
        queueMicrotask(() => callback(value));
        return undefined;
      }
      return Promise.resolve(value);
    };

    const storageLocal = {
      get(
        keys?: string | string[] | Record<string, unknown> | null,
        callback?: (items: Record<string, unknown>) => void,
      ) {
        const data = read();
        let result: Record<string, unknown>;

        if (keys == null) {
          result = { ...data };
        } else if (typeof keys === 'string') {
          result = { [keys]: data[keys] };
        } else if (Array.isArray(keys)) {
          result = {};
          for (const key of keys) {
            if (key in data) result[key] = data[key];
          }
        } else {
          result = { ...keys };
          for (const key of Object.keys(keys)) {
            if (key in data) result[key] = data[key];
          }
        }

        return callbackOrPromise(callback, result);
      },

      set(items: Record<string, unknown>, callback?: () => void) {
        write({ ...read(), ...items });
        return callbackOrPromise(callback, undefined);
      },

      remove(keys: string | string[], callback?: () => void) {
        const data = read();
        for (const key of Array.isArray(keys) ? keys : [keys]) {
          delete data[key];
        }
        write(data);
        return callbackOrPromise(callback, undefined);
      },

      clear(callback?: () => void) {
        write({});
        return callbackOrPromise(callback, undefined);
      },
    };

    const noop = async () => undefined;

    const chromeMock = {
      storage: {
        local: storageLocal,
        session: storageLocal,
        onChanged: {
          addListener: () => undefined,
          removeListener: () => undefined,
        },
      },
      runtime: {
        id: 'nox-player-playwright',
        getManifest: () => ({ version: '0.0.0.0' }),
        getURL: (path: string) => new URL(path, globalThis.location.href).href,
        getPlatformInfo: async () => ({
          os: 'linux',
          arch: 'x86-64',
        }),
      },
      cookies: {
        get: async () => null,
        set: noop,
        remove: noop,
      },
      identity: {
        getRedirectURL: () => 'https://nox-player-playwright.invalid/',
        launchWebAuthFlow: noop,
      },
      search: {
        query: noop,
      },
      tabs: {
        create: noop,
      },
      action: {
        onClicked: { addListener: () => undefined },
      },
    };

    Object.defineProperty(globalThis, 'chrome', {
      value: chromeMock,
      configurable: true,
    });
  });
}
