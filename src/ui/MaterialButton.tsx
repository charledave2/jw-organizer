import { MaterialSymbol } from './MaterialSymbol';
import { ComponentProps } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { AppText } from './AppText';
import { materialType, materialStyles, useAppTheme } from './theme';

type Props = {
  label: string;
  icon?: ComponentProps<typeof MaterialSymbol>['name'];
  variant?: 'filled' | 'tonal' | 'outlined' | 'text' | 'destructive';
  disabled?: boolean;
  onPress: () => void;
};

export function MaterialButton({ label, icon, variant = 'filled', disabled, onPress }: Props) {
  const { colors } = useAppTheme();
  const destructive = variant === 'destructive';
  const filled = variant === 'filled' || destructive;
  const tonal = variant === 'tonal';
  const outlined = variant === 'outlined';
  const foreground = disabled ? colors.onSurface + '61' : filled ? (destructive ? colors.onError : colors.onPrimary) : tonal ? colors.onSecondaryContainer : colors.primary;
  const container = filled ? (destructive ? colors.error : colors.primary) : tonal ? colors.secondaryContainer : 'transparent';
  const backgroundColor = disabled && (filled || tonal) ? colors.onSurface + '1F' : container;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      android_ripple={{ color: colors.onSurface + '1F' }}
      style={({ pressed }) => [
        materialStyles.filledButton,
        styles.button,
        {
          backgroundColor,
          borderWidth: outlined ? 1 : 0,
          borderColor: colors.outline,
        },
        pressed && styles.pressed,
      ]}>
      {icon && <MaterialSymbol name={icon} size={19} color={foreground} />}
      <AppText style={[styles.label, { color: foreground }]}>{label}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { flexDirection: 'row', gap: 8, overflow: 'hidden', paddingVertical: 10, maxWidth: '100%' },
  label: { ...materialType.labelLarge, flexShrink: 1, textAlign: 'center' },
  pressed: { opacity: 0.8 },
});
