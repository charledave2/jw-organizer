import type { BottomTabBarProps } from 'expo-router/tabs';
import { useEffect, useState } from 'react';
import { Image, Keyboard, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import { AppText as Text } from './AppText';
import { MaterialSymbol, SymbolName } from './MaterialSymbol';
import { materialType, useAppTheme } from './theme';

const railWidth = 88;
const drawerWidth = 256;
export const floatingNavigationTopGap = 8;
type NavigationLayout = 'bar' | 'rail' | 'drawer';
type Destination = { name: string; label: string; icon: SymbolName };

const homeDestinations: Destination[] = [
  { name: 'index', label: 'Home', icon: 'space_dashboard' },
  { name: 'records', label: 'Records', icon: 'group' },
  { name: 'notes', label: 'Notes', icon: 'description' },
  { name: 'plan', label: 'Personal', icon: 'checklist' },
];
const secondaryDestinations: Destination[] = [
  { name: 'calendar', label: 'Calendar', icon: 'calendar_today' },
  { name: 'activity', label: 'Activity', icon: 'history' },
  { name: 'reports', label: 'Reports', icon: 'bar_chart' },
  { name: 'reminders', label: 'Reminders', icon: 'notifications' },
];
const settings: Destination = { name: 'settings', label: 'Settings', icon: 'settings' };
const more: Destination = { name: 'more', label: 'More', icon: 'more_horiz' };

export function useNavigationLayout() {
  const { width, height } = useWindowDimensions();
  const layout: NavigationLayout = width < 600 || height < 480 ? 'bar' : width < 1200 ? 'rail' : 'drawer';
  const navigationWidth = layout === 'rail' ? railWidth : layout === 'drawer' ? drawerWidth : 0;
  return { layout, contentWidth: width - navigationWidth };
}

export function OrganizerNavigation({ state, emitter, navigateToTab, insets, layout }: BottomTabBarProps & { layout: NavigationLayout }) {
  const { colors } = useAppTheme();
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const show = Keyboard.addListener('keyboardDidShow', () => setKeyboardVisible(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));
    return () => { show.remove(); hide.remove(); };
  }, []);

  const drawer = layout === 'drawer';
  const rail = layout === 'rail';
  const currentRoute = state.routes[state.index]?.name;
  const secondary = secondaryDestinations.some((entry) => entry.name === currentRoute);
  const renderDestination = ({ name, label, icon }: Destination) => {
    const route = state.routes.find((entry) => entry.name === name);
    if (!route) return null;
    const selected = currentRoute === name;
    const active = selected ||
      (rail && name === 'more' && secondary) ||
      (layout === 'bar' && name === 'index' && (secondary || currentRoute === 'more'));
    const iconColor = active ? colors.onSecondaryContainer : colors.onSurfaceVariant;
    const labelColor = active ? drawer ? colors.onSecondaryContainer : colors.onSurface : colors.onSurfaceVariant;
    return (
      <Pressable
        key={name}
        accessibilityRole={drawer ? 'button' : 'tab'}
        accessibilityLabel={label}
        aria-selected={active}
        onPress={() => {
          const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!selected && !event.defaultPrevented) navigateToTab(route.key);
        }}
        onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
        style={[
          drawer ? styles.drawerItem : styles.stackedItem,
          !drawer && !rail && styles.barItem,
        ]}>
        {({ pressed, focused }: { pressed: boolean; focused?: boolean }) => {
          const indicator = (
            <Svg pointerEvents="none" style={StyleSheet.absoluteFill} width="100%" height="100%">
              {active && <Rect width="100%" height="100%" rx={drawer ? 28 : 16} fill={colors.secondaryContainer} />}
              {(pressed || focused) && <Rect width="100%" height="100%" rx={drawer ? 28 : 16}
                fill={iconColor} opacity={pressed ? 0.16 : 0.12} />}
            </Svg>
          );
          return <>
            {drawer ? indicator : null}
            <View style={!drawer && (rail ? styles.railIndicator : styles.barIndicator)}>
              {!drawer && indicator}
              <MaterialSymbol name={icon} color={iconColor} filled={active} />
            </View>
            <Text numberOfLines={1} style={[
              drawer ? styles.drawerLabel : styles.stackedLabel,
              { color: labelColor },
            ]}>{label}</Text>
          </>;
        }}
      </Pressable>
    );
  };

  if (drawer) {
    return (
      <View style={[styles.drawer, { backgroundColor: colors.surfaceContainerLow, borderColor: colors.outlineVariant, paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <ScrollView contentContainerStyle={styles.drawerContent}>
          <View style={styles.brand}>
            <Image source={require('../../assets/favicon.png')} style={styles.mark} resizeMode="contain" />
            <Text style={[styles.brandText, { color: colors.onSurface }]}>JW Organizer</Text>
          </View>
          <View style={styles.menu}>{homeDestinations.map(renderDestination)}</View>
          <View style={[styles.divider, { backgroundColor: colors.outlineVariant }]} />
          <View style={styles.menu}>{secondaryDestinations.map(renderDestination)}</View>
          <View style={[styles.divider, { backgroundColor: colors.outlineVariant }]} />
          {renderDestination(settings)}
        </ScrollView>
      </View>
    );
  }

  if (rail) {
    return (
      <View style={[styles.rail, { backgroundColor: colors.surfaceContainer, paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <ScrollView contentContainerStyle={styles.railContent} showsVerticalScrollIndicator={false}>
          {[...homeDestinations, more, settings].map(renderDestination)}
        </ScrollView>
      </View>
    );
  }

  if (keyboardVisible) return null;
  return (
    <View style={[styles.barDock, {
      backgroundColor: colors.background,
      paddingLeft: Math.max(14, insets.left + 8),
      paddingRight: Math.max(14, insets.right + 8),
      paddingBottom: Math.max(12, insets.bottom + 6),
    }]}>
      <View accessibilityRole="tablist" accessibilityLabel="Main navigation"
        style={[styles.bar, { backgroundColor: colors.surfaceContainerHigh, borderColor: colors.outlineVariant }]}>
        {[...homeDestinations, settings].map(renderDestination)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  drawer: { width: drawerWidth, borderEndWidth: 1 },
  drawerContent: { paddingHorizontal: 12, paddingTop: 24, paddingBottom: 16 },
  brand: { flexDirection: 'row', gap: 12, alignItems: 'center', paddingHorizontal: 12, marginBottom: 24 },
  mark: { width: 44, height: 44 },
  brandText: { ...materialType.titleLarge },
  menu: { gap: 2 },
  divider: { height: 1, marginHorizontal: 16, marginVertical: 12 },
  drawerItem: { minHeight: 52, borderRadius: 28, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14 },
  drawerLabel: { ...materialType.labelLarge, flexShrink: 1 },
  rail: { width: railWidth },
  railContent: { paddingHorizontal: 6, paddingVertical: 16, gap: 8 },
  barDock: { alignItems: 'center', paddingTop: floatingNavigationTopGap },
  bar: {
    flexDirection: 'row', width: '100%', maxWidth: 520,
    paddingVertical: 4, paddingHorizontal: 4,
    borderRadius: 28, borderWidth: 1,
    elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.18, shadowRadius: 8,
  },
  barItem: { flex: 1, minWidth: 0 },
  stackedItem: { minHeight: 56, alignItems: 'center', justifyContent: 'center', gap: 4, borderRadius: 16 },
  barIndicator: { width: '94%', maxWidth: 64, height: 32, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  railIndicator: { width: 56, height: 32, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  stackedLabel: { ...materialType.labelMedium },
});
