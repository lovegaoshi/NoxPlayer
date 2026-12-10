import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile } from '@ffmpeg/util';

const ffmpeg = new FFmpeg();
let r128gain = 0;

ffmpeg.on('log', ({ message }) => {
  const parseTrackGain = /track_gain = ([-+]?\d+\.\d+) dB/.exec(message);
  if (parseTrackGain !== null) {
    // eslint-disable-next-line prefer-destructuring
    r128gain = Number(parseTrackGain[1]!);
  }
  console.debug(message);
});

// Load lazily on first use instead of a top-level await: this module is in
// the popup's import graph, and blocking module evaluation on the ffmpeg
// wasm download (or failing when the core files are not served, e.g. the
// Vite dev server) would blank the whole UI.
let loadPromise: Promise<boolean> | null = null;
const ensureLoaded = () => {
  if (!loadPromise) {
    loadPromise = ffmpeg.load({
      coreURL: chrome.runtime.getURL('js/ffmpeg-core.js'),
      wasmURL: chrome.runtime.getURL('js/ffmpeg-core.wasm'),
    });
  }
  return loadPromise;
};

export default async (url: string) => {
  await ensureLoaded();
  await ffmpeg.writeFile('temp.m4a', await fetchFile(url));
  await ffmpeg.exec([
    '-nostats',
    '-i',
    'temp.m4a',
    '-filter_complex',
    'replaygain',
    '-f',
    'null',
    '-',
  ]);
  console.debug(`[r128gain] found r128gain: ${r128gain}`);
  return r128gain;
};
