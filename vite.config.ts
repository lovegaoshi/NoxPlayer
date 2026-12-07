import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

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
    stream: 'stream-browserify',
    'stream/promises': r('mocks/stream-promises.js'),
    'stream-browserify/promises': r('mocks/stream-promises.js'),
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

  // BUILD_TARGET selects which entry to build.
  // - "pages" (default): popup + sandbox pages (ESM, code-split OK)
  // - "serviceworker": background service worker (single file, no chunks)
  // - "contentscript": content script (single file, no chunks)
  // This avoids shared chunks that would break MV3 scripts.
  const target = process.env.BUILD_TARGET || 'pages';

  const base = {
    base: './',
    plugins: [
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
          if (id === 'stream' || id === 'node:stream') return 'stream-browserify';
        },
      },
      react(),
    ],
    resolve: sharedResolve,
    define: {
      global: 'globalThis',
      'process.env': JSON.stringify(processEnv),
    },
    // The azusa-player-mobile submodule has a tsconfig that extends a package
    // not installed in this repo; provide tsconfigRaw so esbuild doesn't try to
    // resolve that extends chain.
    esbuild: {
      tsconfigRaw: {
        compilerOptions: {
          jsx: 'automatic',
          target: 'ESNext',
          useDefineForClassFields: true,
        },
      },
    },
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
        rollupOptions: {
          output: {
            inlineDynamicImports: true,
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
        rollupOptions: {
          output: {
            inlineDynamicImports: true,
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
      rollupOptions: {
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
