import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import fs from 'node:fs';

import { traceImportsPlugin } from './scripts/vite-plugin-trace-imports.mts';

const r = (...segments: string[]) => path.resolve(import.meta.dirname, ...segments);

// These packages are React Native / Node-only deps pulled in by the shared
// azusa-player-mobile code. In the web extension build we replace them with
// lightweight mocks (matching the previous webpack NormalModuleReplacementPlugin).
const mockAliases: Record<string, string> = {
  'react-native-track-player': r('mocks/react-native-track-player.js'),
  'react-native-paper': r('mocks/react-native-paper.js'),
  'react-native': r('mocks/react-native.js'),
  'ytdl-core': r('mocks/libmuse.js'),
  '@env': r('mocks/react-native.js'), // no-op stub (webpack fallback: false)
};

const sharedResolve = {
  alias: {
    ...mockAliases,
    '@': r('src'),
    '@utils': r('src/utils'),
    '@hooks': r('src/hooks'),
    '@components': r('src/components'),
    '@constants': r('src/constants'),
    '@contexts': r('src/contexts'),
    '@styles': r('src/styles'),
    '@objects': r('src/objects'),
    '@background': r('src/background'),
    '@stores': r('src/stores'),
    '@enums': r('azusa-player-mobile/src/enums'),
    '@mfsdk': r('azusa-player-mobile/MusicFreePlugins/dist'),
    '@APM': r('azusa-player-mobile/src'),
    // Mirror tsconfig path for deep youtubei.js imports.
    'youtubei.js/dist/src': r('node_modules/youtubei.js/dist/src'),
    // Node polyfills (previously provided by webpack resolve.fallback)
    path: 'path-browserify',
    os: 'os-browserify/browser',
    util: 'util/',
    crypto: 'crypto-browserify',
    buffer: 'buffer/',
    // NOTE: do NOT alias bare `stream` -> `stream-browserify` here; Vite's
    // alias plugin does prefix matching and rewrites `stream/promises` into
    // `stream-browserify/promises` (a non-existent bare specifier). Handle
    // stream via the node-shims plugin instead.
    'stream/promises': r('mocks/stream-promises.js'),
    'stream-browserify/promises': r('mocks/stream-promises.js'),
    'node:stream/promises': r('mocks/stream-promises.js'),
    'fs/promises': r('mocks/fs-promises.js'),
    'node:fs/promises': r('mocks/fs-promises.js'),
    'node:fs': r('mocks/fs.js'),
    zlib: r('mocks/zlib.js'),
    fs: r('mocks/fs.js'),
    module: r('mocks/module.js'),
  },
  extensions: ['.tsx', '.ts', '.js', '.jsx', '.svg', '.png'],
};

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  // Expose env vars as process.env.* for existing source code that reads them.
  const processEnv: Record<string, string> = {
    NODE_ENV: mode === 'production' ? 'production' : 'development',
    ...env,
  };
  // Preserve the legacy DEV flag used by wdyr.ts (process.env.DEV === 'dev').
  if (mode === 'development') processEnv.DEV = 'dev';

  // Some bundled deps (pglite/emscripten, node polyfills) access `process`
  // as a global (e.g. process.cwd(), process.exitCode). Vite's `define`
  // only replaces static `process.env.*` tokens, so provide a runtime shim.
  const processShim =
    `var __noxProcess=globalThis.process=globalThis.process||{};` +
    `__noxProcess.env=Object.assign(__noxProcess.env||{},${JSON.stringify(processEnv)});` +
    `if(typeof __noxProcess.cwd!=='function')__noxProcess.cwd=function(){return '/'};` +
    `if(typeof __noxProcess.version!=='string')__noxProcess.version='';` +
    `if(typeof __noxProcess.platform!=='string')__noxProcess.platform='browser';` +
    `if(__noxProcess.browser===undefined)__noxProcess.browser=true;` +
    `if(typeof __noxProcess.nextTick!=='function')__noxProcess.nextTick=function(cb){var a=[].slice.call(arguments,1);Promise.resolve().then(function(){cb.apply(null,a)})};`

  // BUILD_TARGET selects which entry to build.
  // - "pages" (default): popup + sandbox pages (ESM, code-split OK)
  // - "serviceworker": background service worker (single file, no chunks)
  // - "contentscript": content script (single file, no chunks)
  // This avoids shared chunks that would break MV3 scripts.
  const target = process.env.BUILD_TARGET || 'pages';

  // Import tracing is on for development builds by default. It prints the
  // ancestor chain that pulled a module (RNUtils by default) into the graph,
  // plus every import that module requests (including unresolved ones).
  //   TRACE_IMPORTS=0            disable
  //   TRACE_IMPORTS=1            enable outside development mode
  //   TRACE_IMPORT_PATTERN=foo   trace a different module (RegExp source)
  //   TRACE_IMPORT_VERBOSE=1     also print every resolved edge
  const traceImports =
    process.env.TRACE_IMPORTS === '1' ||
    (process.env.TRACE_IMPORTS !== '0' && mode === 'development');
  const traceImportPattern = process.env.TRACE_IMPORT_PATTERN
    ? new RegExp(process.env.TRACE_IMPORT_PATTERN)
    : undefined;

  // In-memory chrome.* mock for `yarn start` in a plain browser tab. Inlined
  // into <head> on the dev server only (extension pages disallow inline
  // scripts by CSP, and production builds run where real `chrome` exists).
  // It must run before any application module evaluates, since several
  // modules call chrome.* at import time (Storage.ts, GiteeAuth.ts, ...).
  const manifestVersion =
    JSON.parse(fs.readFileSync(r('public/manifest.json'), 'utf8')).version ??
    '0.0.0.0';
  const chromeMockCode = fs
    .readFileSync(r('mocks/chrome.js'), 'utf8')
    .replaceAll('__NOX_MANIFEST_VERSION__', String(manifestVersion));

  const processShimPlugin = {
    name: 'process-shim',
    // Dev server only: extension pages disallow inline scripts by CSP.
    transformIndexHtml(_html: string, ctx: { server?: unknown }) {
      if (!ctx?.server) return;
      return [
        {
          tag: 'script',
          children: chromeMockCode + '\n' + processShim,
          injectTo: 'head-prepend' as const,
        },
      ];
    },
    // Build: prepend to every chunk so process exists before module init.
    renderChunk(code: string) {
      return { code: processShim + '\n' + code, map: null };
    },
  };

  const base = {
    base: './',
    plugins: [
      ...(traceImports
        ? [
            traceImportsPlugin({
              root: import.meta.dirname,
              pattern: traceImportPattern,
              aliases: sharedResolve.alias,
            }),
          ]
        : []),
      {
        name: 'node-shims',
        enforce: 'pre',
        resolveId(id, importer) {
          // pglite does dynamic import('fs/promises') etc. for Node paths; in the
          // browser build we redirect those to no-op stubs.
          if (id === 'stream/promises' || id === 'node:stream/promises' || id === 'stream-browserify/promises') {
            return r('mocks/stream-promises.js');
          }
          if (id === 'fs/promises' || id === 'node:fs/promises' || id.endsWith('/fs/promises')) {
            return r('mocks/fs-promises.js');
          }
          if (id === 'node:fs' || id === 'fs') return r('mocks/fs.js');
          if (id === 'node:zlib' || id === 'zlib') return r('mocks/zlib.js');
          if (id === 'node:module' || id === 'module') return r('mocks/module.js');
          if (id === 'events' || id === 'node:events') return r('mocks/events.js');
          // NOTE: return an absolute path, not the bare specifier: Rolldown's
          // build treats a bare string returned from resolveId as a literal
          // file path ("Could not load stream-browserify"), while the dev
          // server happens to resolve it via the browser resolver.
          if (id === 'stream' || id === 'node:stream') {
            return r('node_modules/stream-browserify/index.js');
          }
        },
      },
      react(),
      processShimPlugin,
    ],
    resolve: sharedResolve,
    define: {
      global: 'globalThis',
      'process.env': JSON.stringify(processEnv),
    },
    // The azusa-player-mobile submodule has a tsconfig that extends a package
    // not installed in this repo. Point the transform at the root tsconfig so
    // Oxc doesn't try to resolve that extends chain.
    tsconfig: r('tsconfig.json'),
    publicDir: target === 'pages' ? 'public' : false,
  } as const;

  if (target === 'serviceworker') {
    return {
      ...base,
      build: {
        outDir: 'build',
        emptyOutDir: false,
        sourcemap: mode !== 'production',
        target: ['chrome112'],
        lib: {
          entry: r('src/serviceworker/index.ts'),
          formats: ['iife'],
          name: 'ServiceWorker',
          fileName: () => 'serviceWorker.js',
        },
        rolldownOptions: {
          output: {
            codeSplitting: false,
          },
        },
      },
    };
  }

  if (target === 'contentscript') {
    return {
      ...base,
      build: {
        outDir: 'build',
        emptyOutDir: false,
        sourcemap: mode !== 'production',
        target: ['chrome112'],
        lib: {
          entry: r('src/scripts/contentscript/index.ts'),
          formats: ['iife'],
          name: 'ContentScript',
          fileName: () => 'js/contentscript.js',
        },
        rolldownOptions: {
          output: {
            codeSplitting: false,
          },
        },
      },
    };
  }

  // pages (default)
  return {
    ...base,
    build: {
      outDir: 'build',
      emptyOutDir: true,
      sourcemap: mode !== 'production',
      target: ['chrome112'],
      rolldownOptions: {
        input: {
          popup: r('popup.html'),
          sandbox: r('sandbox.html'),
          sandboxPOT: r('sandboxPOT.html'),
        },
        output: {
          entryFileNames: 'js/[name].js',
          chunkFileNames: 'js/[name]-[hash].js',
          assetFileNames: (asset) => {
            const name = asset.name ?? '';
            if (name.endsWith('.css')) return 'css/[name][extname]';
            if (/\.(woff2?|ttf|otf|eot)$/.test(name)) return 'fonts/[name][extname]';
            return 'assets/[name][extname]';
          },
        },
      },
    },
    server: {
      port: 3003,
      host: 'localhost',
      open: '/popup.html',
    },
  };
});
