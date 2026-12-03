import { AppText as Text } from './AppText';
import { ReactNode, useState } from 'react';
import { MaterialSymbol } from './MaterialSymbol';
import DateTimePicker, { DateTimePickerAndroid, DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { materialType, materialStyles, ThemeColors, useAppTheme } from './theme';

type FieldProps = { label: string; value: string; onChange: (value: string) => void; compact?: boolean };

export function DateTimeFieldRow({ date, time }: { date: ReactNode; time: ReactNode }) {
  const { fontScale } = useWindowDimensions();
  const column = [rowStyles.column, { flexBasis: 140 * Math.max(1, fontScale) }];
  return <View style={rowStyles.row}>
    <View style={column}>{date}</View>
    <View style={column}>{time}</View>
  </View>;
}

const rowStyles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 12 },
  column: { flexGrow: 1, flexShrink: 1, minWidth: 0, maxWidth: '100%' },
});

function WebPicker({ label, value, onChange, type }: FieldProps & { type: 'date' | 'time' }) {
  const { colors, mode } = useAppTheme();
  const styles = createStyles(colors);
  return <View style={styles.field}>
    <Text style={styles.label}>{label}</Text>
    <input
      type={type}
      aria-label={label}
      value={value}
      onChange={(event) => onChange(event.currentTarget.value)}
      style={{
        minHeight: materialStyles.outlinedField.minHeight,
        border: `1px solid ${colors.outline}`,
        borderRadius: materialStyles.outlinedField.borderRadius,
        paddingInline: materialStyles.outlinedField.paddingHorizontal,
        color: colors.onSurface,
        background: colors.surface,
        font: '16px GoogleSans_400Regular, sans-serif',
        colorScheme: mode,
        minWidth: 0,
        width: '100%',
        boxSizing: 'border-box',
        paddingBlock: 0,
      }}
    />
  </View>;
}

function parseDate(value: string) {
  if (!value) return new Date();
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year || new Date().getFullYear(), (month || 1) - 1, day || 1, 12);
}
function dateKey(date: Date) {
  return `${date.getFullYear()}-${`${date.getMonth() + 1}`.padStart(2, '0')}-${`${date.getDate()}`.padStart(2, '0')}`;
}

export function DateField({ label, value, onChange, compact }: FieldProps) {
  const { colors, mode } = useAppTheme();
  const styles = createStyles(colors);
  const [open, setOpen] = useState(false);
  const current = parseDate(value);
  const onPickerChange = (event: DateTimePickerEvent, selected?: Date) => {
    setOpen(false);
    if (event.type === 'set' && selected) onChange(dateKey(selected));
  };
  const showPicker = () => {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({ value: current, mode: 'date', design: 'material', onChange: onPickerChange });
    } else setOpen(true);
  };
  if (Platform.OS === 'web') return <WebPicker type="date" label={label} value={value} onChange={onChange} />;
  const fullDate = value ? current.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : '';
  const displayDate = value && compact ? current.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : fullDate;
  return <View style={styles.field}>
    <Text style={styles.label}>{label}</Text>
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityValue={{ text: fullDate || 'No date selected' }}
      onPress={showPicker} style={[styles.button, compact && styles.compact]}>
      <MaterialSymbol name="calendar_today" size={17} color={colors.primary} />
      <Text style={[styles.value, !value && styles.placeholder]}>{displayDate || (compact ? 'Select date' : 'Choose a date')}</Text>
      {!compact && <MaterialSymbol name="expand_more" size={15} color={colors.onSurfaceVariant} />}
    </Pressable>
    {open && <DateTimePicker value={current} mode="date" display="default" themeVariant={mode} onChange={onPickerChange} />}
  </View>;
}

export function TimeField({ label, value, onChange, compact }: FieldProps) {
  const { colors, mode } = useAppTheme();
  const styles = createStyles(colors);
  const [open, setOpen] = useState(false);
  const [hours, minutes] = value.split(':').map(Number);
  const current = new Date(); current.setHours(value ? hours : 9, minutes || 0, 0, 0);
  const onPickerChange = (event: DateTimePickerEvent, selected?: Date) => {
    setOpen(false);
    if (event.type === 'set' && selected) onChange(`${`${selected.getHours()}`.padStart(2, '0')}:${`${selected.getMinutes()}`.padStart(2, '0')}`);
  };
  const showPicker = () => {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({ value: current, mode: 'time', design: 'material', onChange: onPickerChange });
    } else setOpen(true);
  };
  if (Platform.OS === 'web') return <WebPicker type="time" label={label} value={value} onChange={onChange} />;
  return <View style={styles.field}>
    <Text style={styles.label}>{label}</Text>
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityValue={{ text: value || 'No time selected' }}
      onPress={showPicker} style={[styles.button, compact && styles.compact]}>
      <MaterialSymbol name="schedule" size={17} color={colors.primary} />
      <Text style={[styles.value, !value && styles.placeholder]}>{value || (compact ? 'Select time' : 'Choose a time')}</Text>
      {!compact && <MaterialSymbol name="expand_more" size={15} color={colors.onSurfaceVariant} />}
    </Pressable>
    {open && <DateTimePicker value={current} mode="time" display="default" themeVariant={mode} onChange={onPickerChange} />}
  </View>;
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  field: { minWidth: 0 },
  label: { ...materialStyles.fieldLabel, color: colors.onSurface },
  button: { ...materialStyles.outlinedField, flexDirection: 'row', alignItems: 'center', gap: 8, borderColor: colors.outline, backgroundColor: colors.surface },
  compact: { paddingHorizontal: 10 },
  value: { ...materialType.bodyLarge, flex: 1, color: colors.onSurface },
  placeholder: { color: colors.onSurfaceVariant },
});
