import React from 'react';
import Tooltip from '@mui/material/Tooltip';
import IconButton from '@mui/material/IconButton';
import SettingsIcon from '@mui/icons-material/Settings';
import { SxProps } from '@mui/material';

import useApp from '@stores/useApp';

interface Props {
  sx: SxProps;
}
export default function PlayerSettingsButton({ sx }: Props) {
  const setShowSettings = useApp((state) => state.setShowSettings);

  return (
    <Tooltip title='播放器设置'>
      <IconButton size='large' onClick={() => setShowSettings(true)}>
        <SettingsIcon sx={sx} />
      </IconButton>
    </Tooltip>
  );
}
