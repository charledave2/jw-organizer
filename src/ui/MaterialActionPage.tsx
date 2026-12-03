import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText as Text } from './AppText';
import { MaterialSymbol } from './MaterialSymbol';
import { floatingNavigationTopGap, useNavigationLayout } from './OrganizerNavigation';
import { materialType, pageMaxWidth, spacing, useAppTheme } from './theme';

const fabHeight = 56;
const fabMargin = 16;

export function MaterialActionPage({ actionLabel, onAction, contentStyle, children }: {
  actionLabel: string;
  onAction: () => void;
  contentStyle: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const { colors } = useAppTheme();
  const { layout, contentWidth } = useNavigationLayout();
  const insets = useSafeAreaInsets();
  const bottom = layout === 'bar' ? fabMargin - floatingNavigationTopGap : fabMargin + insets.bottom;
  const pageEdge = Math.max(0, (contentWidth - pageMaxWidth) / 2) + spacing.lg;
  const end = Math.max(pageEdge, fabMargin + Math.max(insets.left, insets.right));

  return (
    <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={contentStyle}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        {children}
      </ScrollView>
      <View style={[styles.actionArea, { paddingEnd: end, paddingBottom: bottom }]}>
        <View style={[styles.floating, { shadowColor: colors.onSurface }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={actionLabel}
            onPress={onAction}
            style={[styles.fab, { backgroundColor: colors.primaryContainer }]}>
            {({ pressed }) => <>
              {pressed && <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: colors.onPrimaryContainer + '1F' }]} />}
              <MaterialSymbol name="add" size={24} color={colors.onPrimaryContainer} />
              <Text style={[styles.label, { color: colors.onPrimaryContainer }]}>{actionLabel}</Text>
            </>}
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  scroll: { flex: 1 },
  actionArea: { alignItems: 'flex-end', paddingTop: 8 },
  floating: {
    maxWidth: '85%', borderRadius: 16, elevation: 5,
    shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.24, shadowRadius: 4,
  },
  fab: {
    minHeight: fabHeight, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 16, overflow: 'hidden',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  label: { ...materialType.labelLarge, flexShrink: 1 },
});
