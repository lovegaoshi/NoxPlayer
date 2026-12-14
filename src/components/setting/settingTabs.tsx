import React from 'react';
import Box from '@mui/material/Box';
import Switch from '@mui/material/Switch';
import Typography from '@mui/material/Typography';
import CloudSyncIcon from '@mui/icons-material/CloudSync';
import PaletteIcon from '@mui/icons-material/Palette';
import PlayCircleIcon from '@mui/icons-material/PlayCircle';
import TuneIcon from '@mui/icons-material/Tune';
import BuildIcon from '@mui/icons-material/Build';
import { useTranslation } from 'react-i18next';

import useApp from '@stores/useApp';
import { useNoxSetting } from '@APM/stores/useApp';
import SyncSetting from './SyncSetting';
import SkinSetting from './SkinSetting';
import TimerButton from './tabButtons/TimerButton';
import PlayerResetButton from './tabButtons/PlayerResetButton';
import CustomSkinButton from './tabButtons/CustomSkinButton';

// Skins do not define palette.text; their text/caption colors live on
// colorTheme (see e.g. skins/nox.ts). songListColumnHeaderColor is the
// field other screens (song list headers, SkinSetting) use for text.
export function useSettingTextColor() {
  const colorTheme = useApp((state) => state.playerStyle.colorTheme);
  return (
    colorTheme.songListColumnHeaderColor ??
    colorTheme.playlistCaptionColor ??
    colorTheme.myPlayListCaptionColor
  );
}

interface BooleanSettingRowProps {
  settingKey: string;
  label?: string;
  description?: string;
  callback?: () => void;
}

export function BooleanSettingRow({
  settingKey,
  label,
  description,
  callback,
}: BooleanSettingRowProps) {
  const { t } = useTranslation();
  const playerSetting = useNoxSetting((state) => state.playerSetting);
  const setPlayerSetting = useNoxSetting((state) => state.setPlayerSetting);
  const textColor = useSettingTextColor();

  return (
    <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1, py: 0.75 }}>
      <Switch
        sx={{ mt: -0.5 }}
        checked={!!playerSetting[settingKey]}
        onChange={(e) => {
          setPlayerSetting({ [settingKey]: e.target.checked });
          callback?.();
        }}
      />
      <Box>
        <Typography variant='body1' sx={{ color: textColor }}>
          {label ?? t(`GeneralSettings.${settingKey}Name`)}
        </Typography>
        <Typography variant='body2' sx={{ color: textColor, opacity: 0.7 }}>
          {description ?? t(`GeneralSettings.${settingKey}Desc`)}
        </Typography>
      </Box>
    </Box>
  );
}

export type SettingTabId =
  'sync' | 'appearance' | 'playback' | 'advanced' | 'danger';

export interface SettingTab {
  id: SettingTabId;
  label: string;
  description: string;
  icon: React.ReactNode;
  danger?: boolean;
  content: React.ReactNode;
}

export const settingTabs: SettingTab[] = [
  {
    id: 'playback',
    label: '播放与搜索',
    description: '搜索、解析与播放行为的偏好设置',
    icon: <PlayCircleIcon />,
    content: (
      <React.Fragment>
        <BooleanSettingRow settingKey='parseSongName' />
        <BooleanSettingRow settingKey='keepSearchedSongListWhenPlaying' />
        <BooleanSettingRow
          settingKey='loadPlaylistAsArtist'
          label='播放显示歌单名称'
          description='播放歌单时显示歌手为歌单名'
        />
        <BooleanSettingRow settingKey='autoRSSUpdate' />
        <BooleanSettingRow settingKey='noCookieBiliSearch' />
        <BooleanSettingRow settingKey='fastBiliSearch' />
        <BooleanSettingRow settingKey='r128gain' />
        <BooleanSettingRow settingKey='noBiliR128Gain' />
      </React.Fragment>
    ),
  },
  {
    id: 'sync',
    label: '同步备份',
    description: '导出、导入或云端同步你的歌单与播放器设置',
    icon: <CloudSyncIcon />,
    content: <SyncSetting />,
  },
  {
    id: 'appearance',
    label: '外观',
    description: '更换播放器皮肤，或导入自定义皮肤',
    icon: <PaletteIcon />,
    content: (
      <React.Fragment>
        <SkinSetting />
        <Box sx={{ mt: 1 }}>
          <CustomSkinButton />
        </Box>
      </React.Fragment>
    ),
  },
  {
    id: 'advanced',
    label: '高级',
    description: '特殊行为选项，请留意每项的附加说明',
    icon: <TuneIcon />,
    content: (
      <React.Fragment>
        <BooleanSettingRow
          settingKey='sendBiliHeartbeat'
          label='不发送b站播放API'
          description='不发送b站播放API（用来增加视频播放数）API不会使用b号cookie'
        />
        <BooleanSettingRow
          settingKey='memoryEfficiency'
          callback={globalThis.location.reload}
        />
      </React.Fragment>
    ),
  },
  {
    id: 'danger',
    label: '工具箱',
    description: '有趣的小玩意儿',
    icon: <BuildIcon />,
    content: (
      <React.Fragment>
        <Box sx={{ mt: 1 }}>
          <TimerButton AddFavIcon={undefined} btnType='regular' />
        </Box>
        <PlayerResetButton color='error' />
      </React.Fragment>
    ),
  },
];
