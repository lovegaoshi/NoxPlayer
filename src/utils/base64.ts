// Explicit named re-exports: `export * from 'base64-js'` loses its exports
// under Vite dev CJS interop ("does not provide an export named
// 'fromByteArray'"), which breaks every importer of this wrapper.
export { byteLength, toByteArray, fromByteArray } from 'base64-js';
