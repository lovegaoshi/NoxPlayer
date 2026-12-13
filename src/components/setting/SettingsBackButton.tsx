import React from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';

import { safeAlpha } from './settingsColors';

interface Props {
  onBack: () => void;
  textColor?: string;
  borderColor: string;
}

export default function SettingsBackButton({
  onBack,
  textColor,
  borderColor,
}: Props) {
  return (
    <Button
      startIcon={<ArrowBackIcon />}
      onClick={onBack}
      aria-label='返回播放器'
      variant='outlined'
      sx={{
        color: textColor,
        borderColor,
        borderRadius: 999,
        px: { xs: 1.5, md: 2 },
        py: 0.75,
        minHeight: 38,
        flexShrink: 0,
        whiteSpace: 'nowrap',
        textTransform: 'none',
        fontWeight: 600,
        '&:hover': {
          borderColor: safeAlpha(textColor, 0.35),
          backgroundColor: safeAlpha(textColor, 0.08),
        },
      }}
    >
      <Box component='span' sx={{ display: { xs: 'none', sm: 'inline' } }}>
        返回播放器
      </Box>
    </Button>
  );
}
