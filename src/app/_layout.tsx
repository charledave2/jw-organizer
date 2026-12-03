import { AppText as Text } from '../ui/AppText';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Platform, StyleSheet } from 'react-native';
import { Tabs } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { TrackerProvider } from '../state/TrackerContext';
import { AppThemeProvider, useAppTheme } from '../ui/theme';
import { materialSymbolFonts } from '../ui/MaterialSymbol';
import { OrganizerNavigation, useNavigationLayout } from '../ui/OrganizerNavigation';
import { BiometricGate } from '../ui/BiometricGate';
import { AppUpdateManager } from '../ui/AppUpdateCard';
import * as SplashScreen from 'expo-splash-screen';
import * as Notifications from 'expo-notifications';
import { useFonts } from '@expo-google-fonts/google-sans/useFonts';
import { GoogleSans_400Regular } from '@expo-google-fonts/google-sans/400Regular';
import { GoogleSans_500Medium } from '@expo-google-fonts/google-sans/500Medium';
import { GoogleSans_600SemiBold } from '@expo-google-fonts/google-sans/600SemiBold';
import { GoogleSans_700Bold } from '@expo-google-fonts/google-sans/700Bold';

if (Platform.OS !== 'web') {
  void SplashScreen.preventAutoHideAsync();
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
}

function AnimatedSplash() {
  const { colors } = useAppTheme();
  const [visible, setVisible] = useState(true);
  const scale = useRef(new Animated.Value(0.68)).current;
  const opacity = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    void SplashScreen.hideAsync();
    Animated.sequence([
      Animated.spring(scale, { toValue: 1, damping: 8, stiffness: 120, useNativeDriver: true }),
      Animated.delay(430),
      Animated.timing(opacity, { toValue: 0, duration: 280, easing: Easing.out(Easing.quad), useNativeDriver: true }),
    ]).start(() => setVisible(false));
  }, [opacity, scale]);
  if (!visible) return null;
  return <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, splashStyles.container, { backgroundColor: colors.primary, opacity }]}>
    <Animated.View style={{ alignItems: 'center', transform: [{ scale }] }}><Image source={require('../../assets/splash-icon.png')} style={splashStyles.image} resizeMode="contain" /><Text style={[splashStyles.appName, { color: colors.onPrimary }]}>JW Organizer</Text><Text style={[splashStyles.tagline, { color: colors.onPrimary }]}>Personal ministry organizer</Text></Animated.View>
  </Animated.View>;
}

function AppTabs() {
  const { colors, mode } = useAppTheme();
  const { layout } = useNavigationLayout();
  const [fontsLoaded, fontError] = useFonts({ ...materialSymbolFonts, GoogleSans_400Regular, GoogleSans_500Medium, GoogleSans_600SemiBold, GoogleSans_700Bold });
  if (!fontsLoaded && !fontError) return null;

  return <TrackerProvider>
    <BiometricGate>
      <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
      <AppUpdateManager />
      <Tabs
        backBehavior="history"
        tabBar={(props) => <OrganizerNavigation {...props} layout={layout} />}
        screenOptions={{
          headerShown: false,
          tabBarPosition: layout === 'bar' ? 'bottom' : 'left',
          sceneStyle: { backgroundColor: colors.background },
        }}>
        <Tabs.Screen name="index" options={{ title: 'Home' }} />
        <Tabs.Screen name="records" options={{ title: 'Records' }} />
        <Tabs.Screen name="notes" options={{ title: 'Notes' }} />
        <Tabs.Screen name="plan" options={{ title: 'Personal' }} />
        <Tabs.Screen name="settings" options={{ title: 'Settings' }} />
        <Tabs.Screen name="calendar" options={{ title: 'Calendar' }} />
        <Tabs.Screen name="activity" options={{ title: 'Activity' }} />
        <Tabs.Screen name="reports" options={{ title: 'Reports' }} />
        <Tabs.Screen name="reminders" options={{ title: 'Reminders' }} />
        <Tabs.Screen name="more" options={{ title: 'More' }} />
      </Tabs>
    </BiometricGate>
    {Platform.OS !== 'web' && <AnimatedSplash />}
  </TrackerProvider>;
}

export default function RootLayout() {
  return <SafeAreaProvider><AppThemeProvider><AppTabs /></AppThemeProvider></SafeAreaProvider>;
}

const splashStyles = StyleSheet.create({
  container: { zIndex: 99, alignItems: 'center', justifyContent: 'center' },
  image: { width: 146, height: 146 },
  appName: { marginTop: 22, fontSize: 23, fontWeight: '700', letterSpacing: 0.2 },
  tagline: { marginTop: 6, fontSize: 12, fontWeight: '500', letterSpacing: 0.4 },
});
