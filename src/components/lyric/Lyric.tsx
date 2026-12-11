import React, { useEffect, useState, CSSProperties } from 'react';
import TextField from '@mui/material/TextField';
import Grid from '@mui/material/Grid';
import { LyricPlayer } from '@applemusic-like-lyrics/react';
// @ts-expect-error
import '@applemusic-like-lyrics/core/style.css';

import NumberField from '@components/commonUI/NumberField';
import { getName } from '@APM/utils/re';
import { useDebouncedValue } from '@APM/hooks';
import useApp from '@stores/useApp';
import useLyric from '@hooks/useLyric';
import { ReactJkMusicPlayerInstance } from 'react-jinke-music-player';

import LyricSearchBar from './LyricSearchBar';

interface Props {
  currentAudio?: NoxMediaChrome.RJKMAudio;
  currentAudioInst?: ReactJkMusicPlayerInstance;
}

interface LrcViewProps {
  lyricOffset: number;
  lrc: any;
  className: string;
  currentAudioInst?: ReactJkMusicPlayerInstance;
}

function LrcView({ lyricOffset, lrc, currentAudioInst }: LrcViewProps) {
  const currentProgress = useApp((state) => state.currentProgress);
  const { colorTheme } = useApp((state) => state.playerStyle);

  return (
    <div
      className='amll-lyric-player'
      style={
        { '--amll-lp-color': colorTheme.lyricActiveColor } as CSSProperties
      }
    >
      <LyricPlayer
        lyricLines={lrc}
        currentTime={currentProgress * 1000 + +lyricOffset}
        style={{ height: '100%' }}
        onLyricLineClick={(e) => {
          if (!currentAudioInst) return;
          currentAudioInst.currentTime = e.line.getLine().startTime / 1000;
        }}
      />
    </div>
  );
}

export default function Lyric(props: Props) {
  const { colorTheme, ScrollBar } = useApp((state) => state.playerStyle);
  const [songTitle, setSongTitle] = useState('');
  const debouncedSongTitle = useDebouncedValue(songTitle, 1000);

  const { currentAudio, currentAudioInst } = props;
  const audioName = currentAudio ? getName(currentAudio) : '';
  const usedLyric = useLyric(currentAudio);

  useEffect(() => {
    // fetchLRC(audioName, setLyric, setSongTitle)
    setSongTitle(audioName);
  }, [audioName]);

  useEffect(() => {
    if (debouncedSongTitle.length > 0) {
      usedLyric.fetchAndSetLyricOptions(debouncedSongTitle);
    }
  }, [debouncedSongTitle]);

  const onLrcOffsetChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => usedLyric.onLrcOffsetChange(Number(e.target.value));

  const className = ScrollBar().root;

  return (
    <Grid container spacing={1} sx={mStyles.mainContainer}>
      <Grid sx={mStyles.mainGrid} size={4}>
        <Grid container spacing={0} sx={mStyles.subGrid}>
          <Grid sx={mStyles.lrcImgGrid} size={12}>
            <img
              id='LrcImg'
              alt=''
              src={currentAudio?.cover}
              style={{
                maxWidth: '500px',
                boxShadow: colorTheme.lyricImgShadowStyle,
              }}
            />
          </Grid>
          <Grid sx={mStyles.lrcInputGrid} size={12} container spacing={1}>
            <Grid size={3}>
              <NumberField
                label='歌词补偿(毫秒)'
                step={500}
                style={mStyles.lrcOffsetGrid}
                format={{ useGrouping: false }}
                defaultValue={usedLyric.currentTimeOffset}
                onValueChange={(v) => usedLyric.onLrcOffsetChange(Number(v))}
              />
            </Grid>
            <Grid size='grow'>
              <TextField
                sx={mStyles.lrcSearchGrid}
                variant='outlined'
                label='歌词搜索'
                placeholder={songTitle}
                value={songTitle}
                onChange={(e) => setSongTitle(e.target.value)}
              />
            </Grid>
            <Grid sx={mStyles.lrcSearchBarGrid} size={12}>
              <LyricSearchBar
                currentAudio={currentAudio}
                usedLyric={usedLyric}
              />
            </Grid>
          </Grid>
        </Grid>
      </Grid>
      <Grid style={mStyles.lrcGrid} size={8}>
        <LrcView
          className={className}
          lrc={usedLyric.parsedLrc}
          lyricOffset={usedLyric.currentTimeOffset}
          currentAudioInst={currentAudioInst}
        />
      </Grid>
    </Grid>
  );
}

const mStyles = {
  mainContainer: { maxHeight: '100vh', minHeight: '100vh', overflow: 'hidden' },
  mainGrid: {
    align: 'center',
    alignItems: 'center',
    paddingBottom: 10,
    overflow: 'hidden',
    minHeight: 'calc(100% - 100px)',
  },
  subGrid: { maxHeight: '100vh', overflow: 'hidden', marginTop: '50px' },
  lrcImgGrid: {
    align: 'center',
    paddingTop: '8px',
    paddingLeft: '2px',
    overflow: 'hidden',
  },
  lrcInputGrid: {
    paddingTop: '12px',
    align: 'center',
    paddingLeft: '2px',
    overflow: 'hidden',
    width: '500px',
  },
  lrcOffsetGrid: {
    align: 'right',
    paddingRight: '2px',
  },
  lrcOffsetInput: { step: '500' },
  lrcSearchGrid: {
    width: '-webkit-fill-available',
  },
  lrcSearchBarGrid: {
    align: 'center',
    paddingTop: '8px',
    paddingLeft: '2px',
  },
  lrcGrid: {
    paddingBottom: 10,
    overflow: 'auto',
    maxHeight: 'calc(100% - 130px)',
  },
  lrc: { maxHeight: '100%', paddingRight: '80px' },
};
