/**
 * In-memory `chrome.*` mock for running the extension pages in a plain
 * browser tab (e.g. the Vite dev server via `yarn start`).
 *
 * This file is intentionally written as a classic script with no imports or
 * exports so Vite can inline it into the dev-server HTML <head> (see
 * vite.config.mts) before any application module evaluates. It is also
 * imported for its side effects by src/popup/index.tsx as a fallback for
 * non-dev-server builds opened in a browser.
 *
 * Inside a real extension context (`chrome.storage.local` already exists)
 * this installer is a no-op and the real Chrome APIs are used untouched.
 */
(function () {
  var existing = globalThis.chrome;
  if (existing && existing.storage && existing.storage.local && typeof existing.storage.local.get === 'function') {
    return;
  }

  var chrome = existing || {};

  function clone(val) {
    if (val === null || typeof val !== 'object') return val;
    try {
      return globalThis.structuredClone(val);
    } catch (e) {
      try {
        return JSON.parse(JSON.stringify(val));
      } catch (e2) {
        return val;
      }
    }
  }

  // --- chrome.storage -------------------------------------------------------
  // Simple in-memory dictionary KV store per area. Supports both the
  // callback and Promise styles used all over the codebase:
  //   chrome.storage.local.get([key], (result) => ...)
  //   await chrome.storage.local.get(null)
  var manifestVersion = '__NOX_MANIFEST_VERSION__';
  if (manifestVersion.indexOf('__NOX') === 0) manifestVersion = '0.0.0.0';

  function createArea(initial) {
    var store = {};
    if (initial) {
      Object.keys(initial).forEach(function (k) { store[k] = clone(initial[k]); });
    }
    return {
      get: function (keys, callback) {
        var result = {};
        if (keys === null || keys === undefined) {
          Object.keys(store).forEach(function (k) { result[k] = clone(store[k]); });
        } else if (typeof keys === 'string') {
          if (keys in store) result[keys] = clone(store[keys]);
        } else if (Array.isArray(keys)) {
          keys.forEach(function (k) { if (k in store) result[k] = clone(store[k]); });
        } else if (typeof keys === 'object') {
          Object.keys(keys).forEach(function (k) {
            result[k] = k in store ? clone(store[k]) : clone(keys[k]);
          });
        }
        if (callback) callback(result);
        return Promise.resolve(result);
      },
      set: function (items, callback) {
        if (items) {
          Object.keys(items).forEach(function (k) { store[k] = clone(items[k]); });
        }
        if (callback) callback();
        return Promise.resolve();
      },
      remove: function (keys, callback) {
        (Array.isArray(keys) ? keys : [keys]).forEach(function (k) { delete store[k]; });
        if (callback) callback();
        return Promise.resolve();
      },
      clear: function (callback) {
        Object.keys(store).forEach(function (k) { delete store[k]; });
        if (callback) callback();
        return Promise.resolve();
      },
      getBytesInUse: function (keys, callback) {
        var cb = typeof keys === 'function' ? keys : callback;
        if (cb) cb(0);
        return Promise.resolve(0);
      },
    };
  }

  var listenerStub = function () {
    return {
      addListener: function () {},
      removeListener: function () {},
      hasListener: function () { return false; },
    };
  };

  if (!chrome.storage) chrome.storage = {};
  // Seed 'nox-version' at the current manifest version so the version
  // updater in src/utils/versionupdater takes the up-to-date path. With an
  // empty in-memory store it would run every migration and block on an
  // `alert()` notification on every dev-server reload.
  if (!chrome.storage.local) chrome.storage.local = createArea({ 'nox-version': manifestVersion });
  if (!chrome.storage.sync) chrome.storage.sync = createArea();
  if (!chrome.storage.session) chrome.storage.session = createArea();
  if (!chrome.storage.onChanged) chrome.storage.onChanged = listenerStub();

  // --- chrome.runtime -------------------------------------------------------
  if (!chrome.runtime) chrome.runtime = {};
  if (!chrome.runtime.id) chrome.runtime.id = 'nox-dev-mock';
  if (typeof chrome.runtime.getURL !== 'function') {
    chrome.runtime.getURL = function (path) {
      var p = String(path || '').replace(/^\//, '');
      return globalThis.location ? globalThis.location.origin + '/' + p : '/' + p;
    };
  }
  if (typeof chrome.runtime.getManifest !== 'function') {
    chrome.runtime.getManifest = function () {
      return { version: manifestVersion, manifest_version: 3, name: 'nox-player (dev mock)' };
    };
  }
  if (!chrome.runtime.onInstalled) chrome.runtime.onInstalled = listenerStub();
  if (!chrome.runtime.onMessage) chrome.runtime.onMessage = listenerStub();
  if (!chrome.runtime.onStartup) chrome.runtime.onStartup = listenerStub();
  if (typeof chrome.runtime.sendMessage !== 'function') {
    chrome.runtime.sendMessage = function (message, callback) {
      var cb = typeof message === 'function' ? message : callback;
      if (cb) cb(undefined);
      return Promise.resolve(undefined);
    };
  }

  // --- chrome.cookies -------------------------------------------------------
  if (!chrome.cookies) {
    var cookieStore = new Map();
    var cookieKey = function (d) {
      return [d.url || '', d.domain || '', d.name || ''].join('|');
    };
    chrome.cookies = {
      get: function (details, callback) {
        var found = cookieStore.get(cookieKey(details)) || null;
        if (callback) callback(found);
        return Promise.resolve(found);
      },
      getAll: function (details, callback) {
        var cb = typeof details === 'function' ? details : callback;
        var all = Array.from(cookieStore.values());
        if (cb) cb(all);
        return Promise.resolve(all);
      },
      set: function (details, callback) {
        var cookie = Object.assign({}, details);
        cookieStore.set(cookieKey(details), cookie);
        if (callback) callback(cookie);
        return Promise.resolve(cookie);
      },
      remove: function (details, callback) {
        var existed = cookieStore.delete(cookieKey(details));
        if (callback) callback(true);
        return Promise.resolve(existed);
      },
    };
  }

  // --- chrome.identity ------------------------------------------------------
  if (!chrome.identity) {
    chrome.identity = {
      getRedirectURL: function () {
        return globalThis.location ? globalThis.location.origin + '/' : '/';
      },
      launchWebAuthFlow: function (opts, callback) {
        if (callback) callback(undefined);
        return Promise.resolve(undefined);
      },
    };
  }

  // --- chrome.search / chrome.tabs / chrome.action --------------------------
  if (!chrome.search) {
    chrome.search = {
      query: function (details, callback) {
        if (details && details.text && globalThis.open) {
          globalThis.open(
            'https://www.google.com/search?q=' + encodeURIComponent(details.text),
            '_blank',
          );
        }
        if (callback) callback();
      },
    };
  }
  if (!chrome.tabs) {
    chrome.tabs = {
      create: function (createProperties, callback) {
        var url = createProperties && createProperties.url;
        if (url && globalThis.open) globalThis.open(url, '_blank');
        var tab = { url: url };
        if (callback) callback(tab);
        return Promise.resolve(tab);
      },
      query: function (queryInfo, callback) {
        if (callback) callback([]);
        return Promise.resolve([]);
      },
      update: function () { return Promise.resolve({}); },
    };
  }
  if (!chrome.action) chrome.action = { onClicked: listenerStub() };

  // --- chrome.declarativeNetRequest -----------------------------------------
  if (!chrome.declarativeNetRequest) {
    chrome.declarativeNetRequest = {
      getDynamicRules: function (callback) {
        if (callback) callback([]);
        return Promise.resolve([]);
      },
      updateDynamicRules: function (opts, callback) {
        if (callback) callback();
        return Promise.resolve();
      },
    };
  }

  globalThis.chrome = chrome;
  globalThis.__noxChromeMock = true;
})();
