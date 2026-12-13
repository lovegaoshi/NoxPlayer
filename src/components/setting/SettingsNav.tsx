import React from 'react';
import Box from '@mui/material/Box';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';

import { safeAlpha } from './settingsColors';
import { settingTabs, type SettingTabId } from './settingTabs';

interface Props {
  activeTab: SettingTabId;
  onSelect: (tab: SettingTabId) => void;
  textColor?: string;
  primaryColor?: string;
  errorColor: string;
}

export default function SettingsNav({
  activeTab,
  onSelect,
  textColor,
  primaryColor,
  errorColor,
}: Props) {
  return (
    <Box
      component='nav'
      aria-label='设置分类'
      sx={{
        width: { xs: '100%', md: 248 },
        flexShrink: 0,
        position: { xs: 'static', md: 'sticky' },
        top: { md: 88 },
      }}
    >
      <List
        sx={{
          p: 0,
          display: 'flex',
          flexDirection: { xs: 'row', md: 'column' },
          gap: { xs: 1, md: 0.5 },
          overflowX: { xs: 'auto', md: 'visible' },
          width: '100%',
        }}
      >
        {settingTabs.map((tab) => {
          const selected = tab.id === activeTab;
          const accent = tab.danger ? errorColor : textColor;
          return (
            <ListItemButton
              key={tab.id}
              selected={selected}
              onClick={() => onSelect(tab.id)}
              aria-current={selected ? 'true' : undefined}
              sx={{
                color: accent,
                borderRadius: { xs: 999, md: 2 },
                px: 2,
                py: 1.25,
                flexShrink: 0,
                backgroundColor: selected
                  ? safeAlpha(accent, 0.12)
                  : 'transparent',
                boxShadow: {
                  md: selected
                    ? `inset 3px 0 0 ${tab.danger ? errorColor : primaryColor}`
                    : 'none',
                },
                '&:hover': {
                  backgroundColor: safeAlpha(accent, selected ? 0.2 : 0.07),
                },
                '&.Mui-selected': {
                  backgroundColor: safeAlpha(accent, 0.12),
                  '&:hover': {
                    backgroundColor: safeAlpha(accent, 0.2),
                  },
                },
              }}
            >
              <ListItemIcon
                sx={{ color: 'inherit', minWidth: { xs: 28, md: 36 } }}
              >
                {tab.icon}
              </ListItemIcon>
              <ListItemText
                primary={tab.label}
                slotProps={{
                  primary: {
                    sx: {
                      fontWeight: selected ? 600 : 500,
                      whiteSpace: 'nowrap',
                    },
                  },
                  secondary: {
                    sx: {
                      display: { xs: 'none', md: 'block' },
                      opacity: 0.65,
                      mt: 0.25,
                    },
                  },
                }}
              />
            </ListItemButton>
          );
        })}
      </List>
    </Box>
  );
}
