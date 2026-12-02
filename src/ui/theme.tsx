import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { StyleSheet } from 'react-native';
import { getAppSetting, setAppSetting } from '../data/database';

export type ThemeMode = 'light' | 'dark';

// Material Color Utilities Tonal Spot scheme seeded with the organizer's indigo.
const lightColors = {
  background: '#FCF8FF',
  surface: '#FCF8FF',
  surfaceContainerLowest: '#FFFFFF',
  surfaceContainerLow: '#F6F2FA',
  surfaceContainer: '#F0ECF4',
  surfaceContainerHigh: '#EBE7EF',
  surfaceContainerHighest: '#E5E1E9',
  onSurface: '#1C1B21',
  onSurfaceVariant: '#47464F',
  outline: '#787680',
  outlineVariant: '#C8C5D0',
  primary: '#5B5891',
  onPrimary: '#FFFFFF',
  primaryContainer: '#E3DFFF',
  onPrimaryContainer: '#434078',
  secondary: '#5E5C71',
  secondaryContainer: '#E3E0F9',
  onSecondaryContainer: '#464559',
  tertiary: '#7A5367',
  tertiaryContainer: '#FFD8E9',
  onTertiaryContainer: '#603B4F',
  error: '#BA1A1A',
  onError: '#FFFFFF',
  errorContainer: '#FFDAD6',
  onErrorContainer: '#93000A',
  scrim: 'rgba(0, 0, 0, 0.32)',
};

export type ThemeColors = typeof lightColors;

const darkColors: ThemeColors = {
  background: '#131318',
  surface: '#131318',
  surfaceContainerLowest: '#0E0E13',
  surfaceContainerLow: '#1C1B21',
  surfaceContainer: '#201F25',
  surfaceContainerHigh: '#2A292F',
  surfaceContainerHighest: '#35343A',
  onSurface: '#E5E1E9',
  onSurfaceVariant: '#C8C5D0',
  outline: '#928F99',
  outlineVariant: '#47464F',
  primary: '#C4C0FF',
  onPrimary: '#2C2960',
  primaryContainer: '#434078',
  onPrimaryContainer: '#E3DFFF',
  secondary: '#C7C4DC',
  secondaryContainer: '#464559',
  onSecondaryContainer: '#E3E0F9',
  tertiary: '#EAB9D1',
  tertiaryContainer: '#603B4F',
  onTertiaryContainer: '#FFD8E9',
  error: '#FFB4AB',
  onError: '#690005',
  errorContainer: '#93000A',
  onErrorContainer: '#FFDAD6',
  scrim: 'rgba(0, 0, 0, 0.32)',
};

type ThemeValue = { colors: ThemeColors; mode: ThemeMode; setMode: (mode: ThemeMode) => Promise<void> };
const ThemeContext = createContext<ThemeValue>({ colors: lightColors, mode: 'light', setMode: async () => {} });

export function AppThemeProvider({ children }: React.PropsWithChildren) {
  const [mode, setModeState] = useState<ThemeMode>('light');
  useEffect(() => {
    getAppSetting('theme_mode', 'light').then((value) => setModeState(value === 'dark' ? 'dark' : 'light')).catch(() => {});
  }, []);
  const setMode = useCallback(async (next: ThemeMode) => {
    await setAppSetting('theme_mode', next);
    setModeState(next);
  }, []);
  const value = useMemo(() => ({ colors: mode === 'dark' ? darkColors : lightColors, mode, setMode }), [mode, setMode]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme() { return useContext(ThemeContext); }

export const spacing = { xs: 6, sm: 10, md: 16, lg: 22, xl: 30 };

export const materialStyles = StyleSheet.create({
  page: {
    width: '100%',
    maxWidth: 880,
    alignSelf: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: 20,
    paddingBottom: 32,
  },
  headline: { fontSize: 34, lineHeight: 42, fontWeight: '500', letterSpacing: -0.7 },
  body: { fontSize: 14, lineHeight: 20, letterSpacing: 0.1 },
  filledButton: { minHeight: 44, paddingHorizontal: 18, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  floatingButton: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  outlinedField: { minHeight: 50, paddingHorizontal: 14, borderRadius: 8, borderWidth: 1, fontSize: 15 },
  sheet: { width: '100%', maxWidth: 580, alignSelf: 'center', borderTopLeftRadius: 28, borderTopRightRadius: 28 },
});
