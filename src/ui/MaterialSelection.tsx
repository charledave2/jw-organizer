import { Pressable, StyleSheet, View } from 'react-native';
import { AppText as Text } from './AppText';
import { MaterialSymbol } from './MaterialSymbol';
import { materialType, useAppTheme } from './theme';

export function MaterialSegments<T extends string>({ options, value, onChange, label, variant = 'segmented' }: {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  variant?: 'segmented' | 'tabs';
}) {
  const { colors } = useAppTheme();
  const tabs = variant === 'tabs';
  return <View accessibilityRole={tabs ? 'tablist' : 'radiogroup'} accessibilityLabel={label} style={[
    styles.segments,
    tabs ? { borderBottomWidth: 1, borderColor: colors.outlineVariant } :
      { borderRadius: 24, borderWidth: 1, borderColor: colors.outline },
  ]}>
    {options.map((option, index) => {
      const selected = option.value === value;
      const foreground = selected ? tabs ? colors.primary : colors.onSecondaryContainer : colors.onSurfaceVariant;
      return <Pressable
        key={option.value}
        accessibilityRole={tabs ? 'tab' : 'radio'}
        aria-selected={tabs ? selected : undefined}
        aria-checked={tabs ? undefined : selected}
        accessibilityLabel={option.label}
        onPress={() => onChange(option.value)}
        style={({ pressed }) => [
          styles.option,
          !tabs && index > 0 && { borderStartWidth: 1, borderColor: colors.outline },
          { backgroundColor: pressed ? colors.surfaceContainerHighest : !tabs && selected ? colors.secondaryContainer : undefined },
          tabs && { borderBottomWidth: 3, borderBottomColor: selected ? colors.primary : 'transparent' },
        ]}>
        {!tabs && selected && <MaterialSymbol name="check" color={foreground} size={18} />}
        <Text style={[styles.label, { color: foreground }]}>{option.label}</Text>
      </Pressable>;
    })}
  </View>;
}

export function MaterialSwitch({ label, value, onChange, disabled }: {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}) {
  const { colors } = useAppTheme();
  return <Pressable accessibilityRole="switch" accessibilityLabel={label} aria-checked={value}
    disabled={disabled} onPress={() => onChange(!value)} style={({ pressed }) => [
      styles.switchButton,
      pressed && { backgroundColor: colors.surfaceContainerHighest },
      disabled && { opacity: 0.45 },
    ]}>
    <View style={[styles.track, {
      backgroundColor: value ? colors.primary : colors.surfaceContainerHighest,
      borderColor: value ? colors.primary : colors.outline,
      justifyContent: value ? 'flex-end' : 'flex-start',
    }]}>
      <View style={{
        width: value ? 24 : 16, height: value ? 24 : 16, borderRadius: 12,
        backgroundColor: value ? colors.onPrimary : colors.outline,
      }} />
    </View>
  </Pressable>;
}

const styles = StyleSheet.create({
  segments: { flexDirection: 'row', overflow: 'hidden', marginVertical: 8 },
  option: { flex: 1, minWidth: 0, minHeight: 48, paddingVertical: 6, paddingHorizontal: 5,
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 4 },
  label: { ...materialType.labelLarge, flexShrink: 1, textAlign: 'center' },
  switchButton: { minHeight: 48, width: 56, borderRadius: 24, justifyContent: 'center', alignItems: 'center' },
  track: { width: 52, height: 32, borderRadius: 16, borderWidth: 2, paddingHorizontal: 2,
    flexDirection: 'row', alignItems: 'center' },
});
