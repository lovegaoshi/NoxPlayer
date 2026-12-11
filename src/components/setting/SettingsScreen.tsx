import React, { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';

import useApp from '@stores/useApp';
import {
  settingTabs,
  useSettingTextColor,
  type SettingTabId,
} from './settingTabs';

function SettingSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const { colorTheme } = useApp((state) => state.playerStyle);
  const textColor = useSettingTextColor();

  return (
    <Box sx={{ p: 2 }}>
      <Typography
        variant='subtitle1'
        sx={{
          color: colorTheme.myPlayListCaptionColor ?? textColor,
          mb: 1,
        }}
      >
        {title}
      </Typography>
      {children}
    </Box>
  );
}

export default function SettingsScreen() {
  const setShowSettings = useApp((state) => state.setShowSettings);
  const { colorTheme } = useApp((state) => state.playerStyle);
  const textColor = useSettingTextColor();
  const [activeTab, setActiveTab] = useState<SettingTabId>('sync');

  const active =
    settingTabs.find((tab) => tab.id === activeTab) ?? settingTabs[0];

  return (
    <Box
      sx={{
        gridColumn: '1 / -1',
        gridRow: '1 / 3',
        maxHeight: '100%',
        overflowY: 'auto',
        backgroundColor: colorTheme.PCBackgroundColor,
        color: textColor,
      }}
    >
      <Box sx={{ p: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
          <IconButton onClick={() => setShowSettings(false)} aria-label='返回'>
            <ArrowBackIcon />
          </IconButton>
          <Typography variant='h6' sx={{ color: textColor }}>
            播放器设置
          </Typography>
        </Box>

        <Box
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column', md: 'row' },
            gap: 3,
            alignItems: 'flex-start',
          }}
        >
          <Box
            sx={{
              display: 'flex',
              flexDirection: { xs: 'row', md: 'column' },
              flexWrap: 'wrap',
              gap: 1,
              flexShrink: 0,
              width: { md: 220 },
              position: { xs: 'static', md: 'sticky' },
              top: { md: 8 },
            }}
          >
            {settingTabs.map((tab) => {
              const selected = tab.id === activeTab;
              return (
                <Button
                  key={tab.id}
                  startIcon={tab.icon}
                  onClick={() => setActiveTab(tab.id)}
                  color={tab.danger ? 'error' : undefined}
                  sx={{
                    justifyContent: 'flex-start',
                    flexGrow: { xs: 1, md: 0 },
                    color: tab.danger ? undefined : textColor,
                    ...(selected && {
                      backgroundColor: 'rgba(128, 128, 128, 0.25)',
                      '&:hover': {
                        backgroundColor: 'rgba(128, 128, 128, 0.35)',
                      },
                    }),
                  }}
                >
                  {tab.label}
                </Button>
              );
            })}
          </Box>

          <Box sx={{ flex: 1, minWidth: 0, width: '100%' }}>
            <SettingSection title={active.label}>
              {active.content}
            </SettingSection>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
