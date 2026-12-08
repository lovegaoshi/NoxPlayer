import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile } from '@ffmpeg/util';

const ffmpeg = new FFmpeg();
let r128gain = 0;
let loaded = false;

ffmpeg.on('log', ({ message }) => {
  const parseTrackGain = /track_gain = ([-+]?\d+\.\d+) dB/.exec(message);
  if (parseTrackGain !== null) {
    // eslint-disable-next-line prefer-destructuring
    r128gain = Number(parseTrackGain[1]!);
  }
  console.debug(message);
});

const load = async () => {
  if (loaded) return;
  await ffmpeg.load({
    coreURL: chrome.runtime.getURL('js/ffmpeg-core.js'),
    wasmURL: chrome.runtime.getURL('js/ffmpeg-core.wasm'),
  });
  loaded = true;
};

export default async (url: string) => {
  // Load the core lazily: the wasm bundle is large and is only needed once a
  // song's loudness has to be measured.
  await load();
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
