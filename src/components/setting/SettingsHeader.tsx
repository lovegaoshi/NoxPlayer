import React from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

import SettingsBackButton from './SettingsBackButton';

interface Props {
  onBack: () => void;
  activeLabel: string;
  textColor?: string;
  borderColor: string;
  backgroundColor: string;
}

export default function SettingsHeader({
  onBack,
  activeLabel,
  textColor,
  borderColor,
  backgroundColor,
}: Props) {
  return (
    <Box
      component='header'
      sx={{
        position: 'sticky',
        top: 0,
        zIndex: 1100,
        display: 'flex',
        alignItems: 'center',
        gap: 2,
        height: 64,
        px: { xs: 2, md: 3 },
        backgroundColor,
        backdropFilter: 'blur(8px)',
        borderBottom: `1px solid ${borderColor}`,
      }}
    >
      <SettingsBackButton
        onBack={onBack}
        textColor={textColor}
        borderColor={borderColor}
      />
      <Typography
        variant='h6'
        sx={{ color: textColor, fontWeight: 600, lineHeight: 1.25 }}
      >
        播放器设置
      </Typography>
      <Typography
        variant='body2'
        sx={{
          ml: 'auto',
          flexShrink: 0,
          color: textColor,
          opacity: 0.65,
          display: { xs: 'none', sm: 'block' },
        }}
      >
        设置 / {activeLabel}
      </Typography>
    </Box>
  );
}
