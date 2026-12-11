import React, { useEffect } from 'react';
import ReactJkMusicPlayer from 'react-jinke-music-player';
// @ts-expect-error ignore type def for css
import '../../css/react-jinke-player.css';
import { useHotkeys } from 'react-hotkeys-hook';

import usePlayback from '@hooks/usePlayback';
import useApp from '@stores/useApp';
import usePlaybackCount from '@hooks/usePlaybackCount';
import { FavList } from '../Playlists/Player';
import SettingsScreen from '../setting/SettingsScreen';
import LyricOverlay from '../lyric/LyricOverlay';
import Options from './Enum';

const options = { ...Options };

interface Props {
  playlist: NoxMedia.Playlist;
  lastPlayDuration: number;
}
export default function Player({ playlist, lastPlayDuration }: Props) {
  // Sync data to chromeDB

  const {
    params,
    currentAudio,
    currentAudioInst,
    showLyric,
    setShowLyric,
    onPlayModeChange,
    onAudioVolumeChange,
    onAudioListsChange,
    onAudioProgress,
    setCurrentAudioInst,
    customDownloader,
    onCoverClick,
    musicSrcParser,
    onAudioPlay,
    onAudioError,
    initPlayer,
    updatePlaylistRepeatMode,
  } = usePlayback();
  const { increasePlayback } = usePlaybackCount();
  const { appTitle, desktopTheme } = useApp((state) => state.playerStyle);
  const setRJKMref = useApp((state) => state.setRJKMref);
  const RJKMref = useApp((state) => state.RJKMref);
  const showSettings = useApp((state) => state.showSettings);
  const [initialized, setInitialized] = React.useState(false);

  useHotkeys('space', () => {
    if (!currentAudioInst) return;
    // i have no idea why currentAudioInst doesnt have play(), but this works
    // reactJKPlayer's spaceBar prop only listens when it has focus; this allows spacebar
    // listening to pause/play audio at a global level.
    // HACK: properly call play/pause and onPlay/onPause
    // @ts-expect-error
    currentAudioInst.paused ? RJKMref?.play() : RJKMref?.audio.pause();
  });

  // @ts-expect-error
  useHotkeys('pagedown', () => RJKMref?.onPlayNextAudio());
  // @ts-expect-error
  useHotkeys('pageup', () => RJKMref?.onPlayPrevAudio());

  useEffect(() => {
    if (!currentAudio?.name) return;
    document.title = `${currentAudio.name} - ${appTitle}`;
  }, [currentAudio?.name]);

  // Initialization effect
  useEffect(() => {
    initPlayer(playlist, options).then(() => {
      setInitialized(true);
      // @ts-expect-error
      updatePlaylistRepeatMode(playlist, globalThis.musicplayer);
    });
  }, []);

  useEffect(() => {
    if (initialized && currentAudioInst)
      currentAudioInst.currentTime = lastPlayDuration;
  }, [initialized]);

  return (
    <React.Fragment>
      {showSettings ? <SettingsScreen /> : <FavList />}
      <LyricOverlay
        showLyric={showLyric}
        currentAudio={currentAudio}
        currentAudioInst={currentAudioInst}
        closeLyric={() => setShowLyric(false)}
      />
      {params && (
        <ReactJkMusicPlayer
          {...params}
          onPlayNextAudio={increasePlayback}
          onPlayPrevAudio={increasePlayback}
          showMediaSession
          onAudioVolumeChange={onAudioVolumeChange}
          onPlayModeChange={onPlayModeChange}
          onAudioError={onAudioError}
          customDownloader={customDownloader}
          onAudioProgress={onAudioProgress}
          getAudioInstance={setCurrentAudioInst}
          onAudioPlayTrackChange={(_, __, song) => increasePlayback(song.id, 1)}
          onAudioPlay={onAudioPlay}
          onCoverClick={onCoverClick}
          onAudioListsChange={onAudioListsChange}
          theme={desktopTheme}
          musicSrcParser={musicSrcParser}
          ref={(element) => {
            // @ts-expect-error
            globalThis.musicplayer = element;
            element && setRJKMref(element);
          }}
        />
      )}
    </React.Fragment>
  );
}
