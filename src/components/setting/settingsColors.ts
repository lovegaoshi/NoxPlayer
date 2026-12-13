import { alpha } from '@mui/material/styles';

import useApp from '@stores/useApp';
import { useSettingTextColor } from './settingTabs';

// Skins freely use named colors ('black', 'red', ...) which MUI's
// alpha() rejects, so fall back to a neutral translucent grey.
const NAMED_COLORS: Record<string, string> = {
  black: '#000000',
  white: '#ffffff',
  red: '#ff0000',
  green: '#008000',
  grey: '#808080',
  gray: '#808080',
  lightgrey: '#d3d3d3',
  lightgray: '#d3d3d3',
};

export function safeAlpha(color: string | undefined, value: number): string {
  if (!color) return `rgba(128, 128, 128, ${value})`;
  try {
    return alpha(NAMED_COLORS[color.toLowerCase()] ?? color, value);
  } catch {
    return `rgba(128, 128, 128, ${value})`;
  }
}

export interface SettingsColors {
  textColor?: string;
  primaryColor?: string;
  errorColor: string;
  backgroundColor?: string;
  cardBackground?: string;
  borderColor: string;
  headerBackground: string;
}

/**
 * Derives the settings screen's colors from the active skin.
 * Fav* colors are the surfaces skins already design for panels over
 * PCBackgroundColor (which may be translucent or undefined).
 */
export function useSettingsColors(): SettingsColors {
  const { colorTheme } = useApp((state) => state.playerStyle);
  const textColor = useSettingTextColor();

  const palette = colorTheme.palette?.palette ?? colorTheme.palette ?? {};
  const primaryColor =
    palette.primary?.main ??
    colorTheme.playListIconColor ??
    colorTheme.songListColumnHeaderColor ??
    textColor;
  const errorColor = palette.error?.main ?? '#d32f2f';
  const cardBackground =
    colorTheme.FavBackgroundColorSolid ??
    colorTheme.FavBackgroundColor ??
    colorTheme.PCBackgroundColor;

  return {
    textColor,
    primaryColor,
    errorColor,
    backgroundColor: colorTheme.PCBackgroundColor,
    cardBackground,
    borderColor: safeAlpha(textColor, 0.14),
    headerBackground: safeAlpha(
      cardBackground ?? colorTheme.PCBackgroundColor ?? '#808080',
      0.9,
    ),
  };
}
