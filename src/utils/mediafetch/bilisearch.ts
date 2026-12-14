/* eslint-disable prefer-destructuring */
/**
 * refactor:
 * bilisearch workflow:
 * reExtractSearch matches regex patterns and use the corresponding fetch functions;
 * fetch function takes extracted and calls a dataProcess.js fetch function;
 * dataprocess fetch function fetches VIDEOINFO using data.js fetch function, then parses into SONGS
 * data.js fetch function fetches VIDEOINFO.
 * steps to refactor:
 * each site needs a fetch to parse regex extracted, a videoinfo fetcher and a song fetcher.
 */

import { fetchBiliPaginatedAPI } from '@APM/utils/mediafetch/paginatedbili';
import { fastSearchResolveBVID } from '@APM/utils/mediafetch/bilisearch';

import { getBiliSESS } from '../Bilibili/biliCookies';

const URL_BILI_SEARCH =
  'https://api.bilibili.com/x/web-interface/wbi/search/all/v2?search_type=video&keyword={keyword}&page={pn}&tids=3';
// 'https://api.bilibili.com/x/web-interface/wbi/search/type?search_type=video&keyword={keyword}&page={pn}&tids=3';
// TODO: migrate to this wbi one
// 'https://api.bilibili.com/x/web-interface/wbi/search/all/v2?search_type=video&keyword={keyword}&page={pn}&tids=3';

// Mock mode for `yarn start` (Vite dev server in a plain browser tab),
// where requests to api.bilibili.com fail. mocks/chrome.js sets
// `__noxChromeMock` only when it installs its in-memory chrome.* mock
// (i.e. when no real extension APIs exist); inside the real extension the
// flag is unset and the network path below runs unchanged.
const isMockBiliSearch = () =>
  // eslint-disable-next-line no-underscore-dangle -- flag name set by mocks/chrome.js
  (globalThis as { __noxChromeMock?: boolean }).__noxChromeMock === true;

// Raw items shaped like the search/all/v2 video result, fed through
// fastSearchResolveBVID exactly like the real fast-search path. The mock
// always fast-resolves: the non-fast path resolves bvids over the network
// (fetchBiliBVIDs), which is what we are mocking away.
const mockBiliSearchBvObjs = (kword: string) => {
  const keyword = kword.replace(/[<>]/g, '') || 'mock';
  return Array.from({ length: 8 }, (_, i) => {
    const n = i + 1;
    const totalSeconds = 180 + n * 17;
    return {
      bvid: `BV1mock${String(n).padStart(5, '0')}`,
      title: `<em class="keyword">${keyword}</em> - Mock Result ${n}`,
      author: 'Mock Artist',
      mid: 100000 + n,
      pic: `//i0.hdslb.com/bfs/archive/mock-cover-${n}.jpg`,
      duration: `${Math.floor(totalSeconds / 60)}:${String(totalSeconds % 60).padStart(2, '0')}`,
    };
  });
};

const fetchBiliSearchList = async (
  kword: string,
  progressEmitter: (val: number) => void = () => undefined,
  fastSearch = true,
  cookiedSearch = false,
) => {
  if (isMockBiliSearch()) {
    console.info('[bilisearch mock]', kword);
    return fastSearchResolveBVID(mockBiliSearchBvObjs(kword));
  }
  let cookieSESSDATA = null;
  // this API needs a random buvid3 value, or a valid SESSDATA;
  // otherwise will return error 412. for users didnt login to bilibili,
  // setting a random buvid3 would enable this API. should i initialize it
  // in start up?
  if (!cookiedSearch) {
    cookieSESSDATA = await getBiliSESS();
    await chrome.cookies.set({
      url: 'https:api.bilibili.com',
      domain: '.bilibili.com',
      name: 'SESSDATA',
      value: 'dummyval',
    });
  }
  try {
    return await fetchBiliPaginatedAPI({
      url: URL_BILI_SEARCH.replace('{keyword}', kword),
      getMediaCount: (data) => Math.min(data.numResults, data.pagesize * 2),
      getPageSize: (data) => data.pagesize,
      getItems: (js) =>
        js.data.result.find((v: any) => v.result_type === 'video').data,
      progressEmitter,
      resolveBiliBVID: fastSearch
        ? (bvobjs) => fastSearchResolveBVID(bvobjs)
        : undefined,
    });
  } catch (e) {
    console.error(e);
  } finally {
    if (!cookiedSearch) {
      await chrome.cookies.set({
        url: 'https:api.bilibili.com',
        domain: '.bilibili.com',
        name: 'SESSDATA',
        value: cookieSESSDATA?.value,
      });
    }
  }
  return [];
};

const regexFetch = async ({
  url,
  progressEmitter = () => undefined,
  fastSearch = true,
  cookiedSearch = false,
}: NoxNetwork.BiliSearchFetchProps): Promise<NoxNetwork.NoxRegexFetch> => ({
  songList: await fetchBiliSearchList(
    url,
    progressEmitter,
    fastSearch,
    cookiedSearch,
  ),
});

const resolveURL = () => undefined;

const refreshSong = (song: NoxMedia.Song) => song;

export default {
  regexSearchMatch: /space.bilibili\.com\/(\d+)\/video/,
  regexFetch,
  regexResolveURLMatch: /^null-/,
  resolveURL,
  refreshSong,
};
