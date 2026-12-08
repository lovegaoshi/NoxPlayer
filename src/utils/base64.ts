// base64-js is CommonJS. Vite's dev dependency optimizer exposes it as a
// default export only, so `export * from 'base64-js'` would not expose any
// named exports in dev. Re-export the functions explicitly instead.
import base64js from 'base64-js';

export const { byteLength, toByteArray, fromByteArray } = base64js;
