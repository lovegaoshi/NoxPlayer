import React from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

import { safeAlpha } from './settingsColors';
import { type SettingTab } from './settingTabs';

interface Props {
  tab: SettingTab;
  textColor?: string;
  primaryColor?: string;
  errorColor?: string;
}

export default function SettingsTabHeader({
  tab,
  textColor,
  primaryColor,
  errorColor,
}: Props) {
  const accent = tab.danger ? errorColor : primaryColor;

  return (
    <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2, mb: 2.5 }}>
      <Box
        sx={{
          width: 48,
          height: 48,
          borderRadius: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          color: accent,
          backgroundColor: safeAlpha(accent, 0.12),
          border: `1px solid ${safeAlpha(accent, 0.25)}`,
        }}
      >
        {tab.icon}
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography
          variant='h5'
          sx={{ color: textColor, fontWeight: 600, lineHeight: 1.25 }}
        >
          {tab.label}
        </Typography>
        <Typography
          variant='body2'
          sx={{ color: textColor, opacity: 0.7, mt: 0.5 }}
        >
          {tab.description}
        </Typography>
      </Box>
    </Box>
  );
}
