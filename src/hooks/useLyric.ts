import parser from 'react-native-lyric/src/util/parser/parser';
import { toAmllLyricLines } from 'react-native-lyric/src/util/parser/parse2TTML';

import useLyric from '@APM/hooks/useLyric';
import { LrcSource } from '@APM/enums/LyricFetch';

// HACK: instead of a local lrc cache, just use a simple global var cache...?
// TODO: make a proper cache
const cachedLrc = new Map<
  string,
  { lyricDetail: NoxMedia.LyricDetail; lrc: string }
>();

export default (currSong?: NoxMedia.Song) => {
  const usedLyric = useLyric(currSong, (t) => toAmllLyricLines(parser(t)));
  const fetchAndSetLyricOptions = (adhocTitle = currSong?.name) =>
    usedLyric.fetchAndSetLyricOptions(adhocTitle, [
      LrcSource.Kugou,
      LrcSource.QQ,
      LrcSource.BiliBili,
      LrcSource.LrcLib,
    ]);

  const getLrcFromLocal = async (song?: NoxMedia.Song) => {
    const cachedData = cachedLrc.get(song?.id ?? '');
    if (cachedData === undefined) return;
    return {
      lrcDetail: cachedData.lyricDetail,
      localLrc: cachedData.lrc,
    };
  };

  const loadLocalLrc = async (
    lyricPromise: Promise<NoxLyric.NoxFetchedLyric[]>,
  ) => {
    const localLrcColle = getLrcFromLocal(currSong);
    return usedLyric.loadLocalLrc(getLrcFromLocal(currSong), async () =>
      searchAndSetCurrentLyric({
        resolvedLrcOptions: await lyricPromise,
        resolvedLyric: (await localLrcColle)?.lrcDetail,
      }),
    );
  };

  const updateLyricMapping = ({
    resolvedLrc,
    newLrcDetail = {},
    song,
    lrc,
    currentTimeOffset,
  }: NoxLyric.UpdateLyricMapping) => {
    if (resolvedLrc) {
      const lyricDetail: NoxMedia.LyricDetail = {
        songId: song.id,
        lyricKey: resolvedLrc.key,
        lyricOffset: currentTimeOffset,
        ...newLrcDetail,
        // TODO: do not store this in ChromeStorage that can be synced
        lyric: '',
        source: resolvedLrc.source,
      };
      cachedLrc.set(song.id, { lyricDetail, lrc });
      usedLyric.setLyricMapping(lyricDetail);
    }
  };

  const searchAndSetCurrentLyric = ({
    index = 0,
    resolvedLrcOptions = usedLyric.lrcOptions,
    resolvedLyric,
    song = currSong,
  }: NoxLyric.SearchLyricL) =>
    usedLyric.searchAndSetCurrentLyric({
      updateLyricMapping,
      index,
      resolvedLrcOptions,
      resolvedLyric,
      song,
    });

  const initTrackLrcLoad = () =>
    usedLyric.initTrackLrcLoad(
      fetchAndSetLyricOptions,
      loadLocalLrc,
      searchAndSetCurrentLyric,
    );

  return {
    ...usedLyric,
    fetchAndSetLyricOptions,
    initTrackLrcLoad,
    searchAndSetCurrentLyric,
  };
};
