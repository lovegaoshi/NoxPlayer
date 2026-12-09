// In-memory chrome.* mock for running in a plain browser tab (yarn start).
// Must be evaluated before any app module that touches chrome.* at import
// time (e.g. Storage.ts, GiteeAuth.ts). No-op inside a real extension.
// The Vite dev server also inlines mocks/chrome.js into <head>; see
// vite.config.mts.
import '../../mocks/chrome';
// @ts-expect-error ignore type def for css
import '../css/popup.css';
import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';

const container = globalThis.document.getElementById('root');
const root = createRoot(container!); // createRoot(container!) if you use TypeScript
root.render(<App />);
