import React, { useState } from 'react';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import { useHotkeys } from 'react-hotkeys-hook';

import useApp from '@stores/useApp';
import { useSettingsColors } from './settingsColors';
import SettingsHeader from './SettingsHeader';
import SettingsNav from './SettingsNav';
import SettingsTabHeader from './SettingsTabHeader';
import { settingTabs, type SettingTabId } from './settingTabs';

export default function SettingsScreen() {
  const setShowSettings = useApp((state) => state.setShowSettings);
  const colors = useSettingsColors();
  const [activeTab, setActiveTab] = useState<SettingTabId>('sync');

  const active =
    settingTabs.find((tab) => tab.id === activeTab) ?? settingTabs[0];

  useHotkeys('esc', () => setShowSettings(false));

  return (
    <Box
      sx={{
        gridColumn: '1 / -1',
        gridRow: '1 / 3',
        maxHeight: '100%',
        overflowY: 'auto',
        backgroundColor: colors.backgroundColor,
        color: colors.textColor,
      }}
    >
      <SettingsHeader
        onBack={() => setShowSettings(false)}
        activeLabel={active.label}
        textColor={colors.textColor}
        borderColor={colors.borderColor}
        backgroundColor={colors.headerBackground}
      />

      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          alignItems: 'flex-start',
          gap: { xs: 2, md: 3 },
          width: '100%',
          maxWidth: 1184,
          mx: 'auto',
          px: { xs: 2, md: 3 },
          py: { xs: 2, md: 3 },
        }}
      >
        <SettingsNav
          activeTab={activeTab}
          onSelect={(tab) => setActiveTab(tab)}
          textColor={colors.textColor}
          primaryColor={colors.primaryColor}
          errorColor={colors.errorColor}
        />

        <Box
          component='main'
          sx={{ flex: 1, minWidth: 0, width: '100%', maxWidth: 864 }}
        >
          <SettingsTabHeader
            tab={active}
            textColor={colors.textColor}
            primaryColor={colors.primaryColor}
            errorColor={colors.errorColor}
          />
          <Paper
            elevation={0}
            sx={{
              borderRadius: 3,
              border: `1px solid ${colors.borderColor}`,
              backgroundColor: colors.cardBackground,
              color: colors.textColor,
              overflow: 'hidden',
            }}
          >
            <Box sx={{ p: { xs: 2, md: 2.5 } }}>{active.content}</Box>
          </Paper>
        </Box>
      </Box>
    </Box>
  );
}
