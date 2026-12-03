import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText as Text } from './AppText';
import { MaterialSymbol } from './MaterialSymbol';
import { materialType, useAppTheme } from './theme';

type Props = {
  visible: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  variant?: 'sheet' | 'dialog' | 'fullscreen';
  closeLabel?: string;
  headerAction?: ReactNode;
  icon?: 'delete' | 'refresh' | 'cloud_download' | 'info';
  actions?: ReactNode;
  children: ReactNode;
};

export function MaterialIconButton({ label, icon, onPress, disabled }: {
  label: string;
  icon: React.ComponentProps<typeof MaterialSymbol>['name'];
  onPress: () => void;
  disabled?: boolean;
}) {
  const { colors } = useAppTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [styles.iconButton, pressed && { backgroundColor: colors.surfaceContainerHighest }]}>
      <MaterialSymbol name={icon} color={disabled ? colors.onSurface + '61' : colors.onSurfaceVariant} />
    </Pressable>
  );
}

export function MaterialOverlay({
  visible, onClose, title, subtitle, variant = 'sheet', closeLabel = 'Close', headerAction, icon, actions, children,
}: Props) {
  const { colors } = useAppTheme();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const fullscreen = variant === 'fullscreen';
  const sheet = variant === 'sheet' && width < 600;
  const dialog = variant === 'dialog';

  return (
    <Modal visible={visible} transparent={!fullscreen} animationType={sheet ? 'slide' : 'fade'} onRequestClose={onClose}
      statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[
          styles.backdrop,
          { backgroundColor: fullscreen ? colors.surface : colors.scrim },
          sheet && { justifyContent: 'flex-end', paddingTop: insets.top + 16 },
          !sheet && !fullscreen && {
            paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16, paddingHorizontal: 16,
          },
        ]}>
          <View accessibilityViewIsModal style={[
            styles.panel, { backgroundColor: dialog ? colors.surfaceContainerHigh : colors.surfaceContainerLow },
            sheet && [styles.sheet, { paddingBottom: Math.max(20, insets.bottom + 12) }],
            fullscreen && [styles.fullscreen, { paddingTop: insets.top, paddingBottom: insets.bottom, backgroundColor: colors.surface }],
            dialog && styles.dialog,
          ]}>
            {sheet && <View style={[styles.handle, { backgroundColor: colors.onSurfaceVariant }]} />}
            {icon && (
              <View style={[styles.dialogIcon, { backgroundColor: icon === 'delete' ? colors.errorContainer : colors.secondaryContainer }]}>
                <MaterialSymbol name={icon} color={icon === 'delete' ? colors.onErrorContainer : colors.onSecondaryContainer} />
              </View>
            )}
            <View style={[styles.header, fullscreen && styles.fullscreenHeader]}>
              {fullscreen && <MaterialIconButton label={closeLabel} icon="close" onPress={onClose} />}
              <View style={styles.headings}>
                <Text accessibilityRole="header" style={[styles.title, { color: colors.onSurface }]}>{title}</Text>
                {subtitle && <Text style={[styles.subtitle, { color: colors.onSurfaceVariant }]}>{subtitle}</Text>}
              </View>
              {headerAction}
              {!dialog && !fullscreen && <MaterialIconButton label={closeLabel} icon="close" onPress={onClose} />}
            </View>
            {fullscreen ? children : (
              <ScrollView style={styles.scroll} contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
                {children}
              </ScrollView>
            )}
            {actions && <View style={styles.actions}>{actions}</View>}
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  panel: { width: '100%', maxWidth: 560, maxHeight: '100%', minHeight: 0, borderRadius: 28, padding: 22, overflow: 'hidden' },
  dialog: { maxWidth: 480 },
  sheet: { maxWidth: '100%', borderBottomLeftRadius: 0, borderBottomRightRadius: 0, paddingTop: 14 },
  fullscreen: { flex: 1, maxWidth: '100%', borderRadius: 0, paddingHorizontal: 0 },
  fullscreenHeader: { paddingHorizontal: 12, minHeight: 64 },
  handle: { width: 32, height: 4, opacity: 0.4, borderRadius: 2, alignSelf: 'center', marginBottom: 12 },
  dialogIcon: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 48, flexShrink: 0, marginBottom: 4 },
  headings: { flex: 1, minWidth: 0 },
  title: { ...materialType.headlineSmall },
  subtitle: { ...materialType.bodyMedium, marginTop: 2 },
  iconButton: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  scroll: { flexGrow: 0, flexShrink: 1, minHeight: 0 },
  body: { paddingVertical: 4 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', flexWrap: 'wrap', gap: 8, flexShrink: 0, marginTop: 16 },
});
