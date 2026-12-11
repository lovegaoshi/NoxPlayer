import React from 'react';
import Dialog from '@mui/material/Dialog';
import IconButton from '@mui/material/IconButton';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import Slide from '@mui/material/Slide';
import { TransitionProps } from '@mui/material/transitions';

import Lyric from './Lyric';

const myTransition = React.forwardRef(function Transition(
  props: TransitionProps & {
    children: React.ReactElement<any, any>;
  },
  ref: React.Ref<unknown>,
) {
  return <Slide direction='up' ref={ref} {...props} />;
});

interface Props {
  currentAudio?: NoxMediaChrome.RJKMAudio;
  showLyric: boolean;
  closeLyric?: () => void;
}
export default function LyricOverlay({
  currentAudio,
  showLyric,
  closeLyric = () => {},
}: Props) {
  return (
    <div>
      <Dialog
        fullScreen
        open={showLyric}
        onClose={closeLyric}
        hideBackdrop
        slots={{ transition: myTransition }}
        slotProps={{
          paper: {
            style: {
              backgroundImage: `url(${currentAudio?.cover})`,
              backgroundSize: 'cover',
              boxShadow: 'none',
            },
          },
        }}
      >
        <div
          id='blur-glass'
          style={{
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          }}
        >
          <IconButton
            color='inherit'
            onClick={closeLyric}
            aria-label='close'
            style={{ borderRadius: '0' }}
          >
            <KeyboardArrowDownIcon />
          </IconButton>
          <Lyric currentAudio={currentAudio} />
        </div>
      </Dialog>
    </div>
  );
}
