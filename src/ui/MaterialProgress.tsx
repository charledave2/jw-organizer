import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useAppTheme } from './theme';

function useProgressMotion(enabled: boolean, restingFraction = 0) {
  const fraction = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    let animation: Animated.CompositeAnimation | undefined;
    const configureMotion = (reduceMotion: boolean) => {
      if (!active) return;
      animation?.stop();
      fraction.setValue(reduceMotion ? restingFraction : 0);
      if (reduceMotion) return;
      animation = Animated.loop(Animated.timing(fraction, {
        toValue: 1,
        duration: 1250,
        easing: Easing.linear,
        useNativeDriver: true,
        isInteraction: false,
      }));
      animation.start();
    };
    const listener = AccessibilityInfo.addEventListener('reduceMotionChanged', configureMotion);
    void AccessibilityInfo.isReduceMotionEnabled().then(configureMotion).catch(() => configureMotion(false));
    return () => {
      active = false;
      animation?.stop();
      listener.remove();
    };
  }, [enabled, fraction, restingFraction]);
  return fraction;
}

export function CircularProgress({ label, size = 32, color }: { label: string; size?: number; color?: string }) {
  const { colors } = useAppTheme();
  const progress = useProgressMotion(true);
  const rotate = progress.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  return <View accessibilityRole="progressbar" accessibilityLabel={label} aria-busy>
    <Animated.View style={{ transform: [{ rotate }] }}>
      <Svg width={size} height={size} viewBox="0 0 40 40" aria-hidden>
        <Path d="M 37.2 25.3 A 18 18 0 1 1 14.7 2.8" fill="none" stroke={colors.secondaryContainer} strokeWidth={4} strokeLinecap="round" />
        <Path d="M 20 2 A 18 18 0 0 1 38 20" fill="none" stroke={color ?? colors.primary} strokeWidth={4} strokeLinecap="round" />
      </Svg>
    </Animated.View>
  </View>;
}

export function LinearProgress({ label, value }: { label: string; value?: number }) {
  const { colors } = useAppTheme();
  const [width, setWidth] = useState(0);
  const indeterminate = value === undefined || !Number.isFinite(value);
  const motion = useProgressMotion(indeterminate, 0.5);
  const percent = indeterminate ? 0 : Math.max(0, Math.min(100, value));
  const segmentWidth = width * 0.32;
  const travel = motion.interpolate({
    inputRange: [0, 1],
    outputRange: [-segmentWidth, width],
  });

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      aria-busy={indeterminate}
      aria-valuemin={indeterminate ? undefined : 0}
      aria-valuemax={indeterminate ? undefined : 100}
      aria-valuenow={indeterminate ? undefined : percent}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={styles.linear}>
      {indeterminate ? <>
        <View style={[StyleSheet.absoluteFill, styles.segment, { backgroundColor: colors.secondaryContainer }]} />
        <Animated.View style={[styles.segment, {
          backgroundColor: colors.primary,
          position: 'absolute',
          width: segmentWidth,
          transform: [{ translateX: travel }],
        }]} />
      </> : <>
        {percent > 0 && <View style={[styles.segment, { flex: percent, backgroundColor: colors.primary }]} />}
        {percent < 100 && <View style={[styles.segment, {
          flex: 100 - percent,
          marginStart: percent > 0 ? Math.min(4, width * (1 - percent / 100) / 2) : 0,
          backgroundColor: colors.secondaryContainer,
        }]} />}
        {width * (1 - percent / 100) > 12 && <View style={[styles.stop, { backgroundColor: colors.primary }]} />}
      </>}
    </View>
  );
}

const styles = StyleSheet.create({
  linear: { height: 4, borderRadius: 2, flexDirection: 'row', position: 'relative', overflow: 'hidden' },
  segment: { height: 4, borderRadius: 2 },
  stop: { position: 'absolute', end: 0, width: 4, height: 4, borderRadius: 2 },
});
