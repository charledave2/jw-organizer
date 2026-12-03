import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Appearance, Platform, StyleSheet, useColorScheme } from 'react-native';
import { materialPalettes, PaletteId, ThemeColors } from './materialPalettes';
import { getAppSetting, setAppSetting } from '../data/database';

export type ThemeMode = 'light' | 'dark';
type ThemePreference = ThemeMode | 'system';

export type { ThemeColors } from './materialPalettes';

type ThemeValue = {
  colors: ThemeColors;
  mode: ThemeMode;
  preference: ThemePreference;
  palette: PaletteId;
  setMode: (mode: ThemePreference) => Promise<void>;
  setPalette: (palette: PaletteId) => Promise<void>;
  reloadPreferences: () => Promise<void>;
};
const defaultPalette = materialPalettes[0];
async function readPreferences() {
  const [storedMode, storedPalette] = await Promise.all([
    getAppSetting('theme_mode', 'light'),
    getAppSetting('theme_palette', defaultPalette.id),
  ]);
  const preference: ThemePreference = storedMode === 'system' || storedMode === 'dark' ? storedMode : 'light';
  return { preference, palette: materialPalettes.find(({ id }) => id === storedPalette)?.id ?? defaultPalette.id };
}

const ThemeContext = createContext<ThemeValue>({
  colors: defaultPalette.light,
  mode: 'light',
  preference: 'light',
  palette: defaultPalette.id,
  setMode: async () => {},
  setPalette: async () => {},
  reloadPreferences: async () => {},
});

export function AppThemeProvider({ children }: React.PropsWithChildren) {
  const [preference, setPreference] = useState<ThemePreference>('light');
  const [palette, setPaletteState] = useState<PaletteId>(defaultPalette.id);
  const systemScheme = useColorScheme();
  const mode = preference === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : preference;
  const applyPreferences = useCallback(({ preference, palette }: Awaited<ReturnType<typeof readPreferences>>) => {
    setPreference(preference);
    setPaletteState(palette);
  }, []);
  useEffect(() => {
    let active = true;
    readPreferences().then((settings) => {
      if (active) applyPreferences(settings);
    }).catch(() => {});
    return () => { active = false; };
  }, [applyPreferences]);
  const reloadPreferences = useCallback(async () => applyPreferences(await readPreferences()), [applyPreferences]);
  const setMode = useCallback(async (next: ThemePreference) => {
    await setAppSetting('theme_mode', next);
    setPreference(next);
  }, []);
  const setPalette = useCallback(async (next: PaletteId) => {
    await setAppSetting('theme_palette', next);
    setPaletteState(next);
  }, []);
  useEffect(() => {
    if (Platform.OS === 'android') Appearance.setColorScheme(preference === 'system' ? 'auto' : preference);
  }, [preference]);
  const value = useMemo(() => {
    const scheme = materialPalettes.find(({ id }) => id === palette) ?? defaultPalette;
    return { colors: scheme[mode], mode, preference, palette, setMode, setPalette, reloadPreferences };
  }, [mode, preference, palette, setMode, setPalette, reloadPreferences]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme() { return useContext(ThemeContext); }

export const spacing = { xs: 6, sm: 10, md: 16, lg: 22, xl: 30 };

export const pageMaxWidth = 880;

export const materialType = StyleSheet.create({
  headlineLarge: { fontSize: 32, lineHeight: 40, fontWeight: '400' },
  headlineSmall: { fontSize: 24, lineHeight: 32, fontWeight: '400' },
  titleLarge: { fontSize: 22, lineHeight: 28, fontWeight: '400' },
  titleMedium: { fontSize: 16, lineHeight: 24, fontWeight: '500', letterSpacing: 0.15 },
  titleSmall: { fontSize: 14, lineHeight: 20, fontWeight: '500', letterSpacing: 0.1 },
  bodyLarge: { fontSize: 16, lineHeight: 24, fontWeight: '400', letterSpacing: 0.5 },
  bodyMedium: { fontSize: 14, lineHeight: 20, fontWeight: '400', letterSpacing: 0.25 },
  bodySmall: { fontSize: 12, lineHeight: 16, fontWeight: '400', letterSpacing: 0.4 },
  labelLarge: { fontSize: 14, lineHeight: 20, fontWeight: '500', letterSpacing: 0.1 },
  labelMedium: { fontSize: 12, lineHeight: 16, fontWeight: '500', letterSpacing: 0.5 },
});

export const materialStyles = StyleSheet.create({
  page: {
    width: '100%',
    maxWidth: pageMaxWidth,
    alignSelf: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: 20,
    paddingBottom: 32,
  },
  pageHeader: { minHeight: 65, flexDirection: 'row', alignItems: 'center', gap: 6 },
  headline: materialType.headlineLarge,
  body: materialType.bodyMedium,
  filledButton: { minHeight: 48, paddingHorizontal: 18, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  fieldLabel: { ...materialType.labelMedium, marginTop: 12, marginBottom: 6 },
  outlinedField: {
    minHeight: 52, minWidth: 0, paddingHorizontal: 12, paddingVertical: 0,
    borderRadius: 8, borderWidth: 1, fontSize: materialType.bodyLarge.fontSize,
  },
});
