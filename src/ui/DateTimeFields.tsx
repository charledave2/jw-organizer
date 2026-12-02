import { AppText as Text } from './AppText';
import { useState } from 'react';
import { MaterialSymbol } from './MaterialSymbol';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { materialStyles, ThemeColors, useAppTheme } from './theme';

type FieldProps = { label: string; value: string; onChange: (value: string) => void };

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
        font: '15px GoogleSans_400Regular, sans-serif',
        colorScheme: mode,
        minWidth: 0,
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

export function DateField({ label, value, onChange }: FieldProps) {
  const { colors } = useAppTheme();
  const styles = createStyles(colors);
  const [open, setOpen] = useState(false);
  const current = parseDate(value);
  const onPickerChange = (event: DateTimePickerEvent, selected?: Date) => {
    setOpen(false);
    if (event.type === 'set' && selected) onChange(dateKey(selected));
  };
  if (Platform.OS === 'web') return <WebPicker type="date" label={label} value={value} onChange={onChange} />;
  return <View style={styles.field}><Text style={styles.label}>{label}</Text><Pressable accessibilityRole="button" accessibilityLabel={`Choose a date for ${label}`} onPress={() => setOpen(true)} style={styles.button}><MaterialSymbol name="calendar_today" size={17} color={colors.primary}/><Text style={[styles.value, !value && styles.placeholder]}>{value ? current.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : 'Choose a date'}</Text><MaterialSymbol name="expand_more" size={15} color={colors.onSurfaceVariant}/></Pressable>{open ? <DateTimePicker value={current} mode="date" display="default" onChange={onPickerChange} /> : null}</View>;
}

export function TimeField({ label, value, onChange }: FieldProps) {
  const { colors } = useAppTheme();
  const styles = createStyles(colors);
  const [open, setOpen] = useState(false);
  const [hours, minutes] = value.split(':').map(Number);
  const current = new Date(); current.setHours(value ? hours : 9, minutes || 0, 0, 0);
  const onPickerChange = (event: DateTimePickerEvent, selected?: Date) => {
    setOpen(false);
    if (event.type === 'set' && selected) onChange(`${`${selected.getHours()}`.padStart(2, '0')}:${`${selected.getMinutes()}`.padStart(2, '0')}`);
  };
  if (Platform.OS === 'web') return <WebPicker type="time" label={label} value={value} onChange={onChange} />;
  return <View style={styles.field}><Text style={styles.label}>{label}</Text><Pressable accessibilityRole="button" accessibilityLabel={`Choose a time for ${label}`} onPress={() => setOpen(true)} style={styles.button}><MaterialSymbol name="schedule" size={17} color={colors.primary}/><Text style={styles.value}>{value || 'Choose a time'}</Text><MaterialSymbol name="expand_more" size={15} color={colors.onSurfaceVariant}/></Pressable>{open ? <DateTimePicker value={current} mode="time" display="default" onChange={onPickerChange} /> : null}</View>;
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  field: { flex: 1 },
  label: { fontSize: 12, fontWeight: '600', color: colors.onSurface, marginTop: 11, marginBottom: 6 },
  button: { ...materialStyles.outlinedField, flexDirection: 'row', alignItems: 'center', gap: 8, borderColor: colors.outline, backgroundColor: colors.surface },
  value: { flex: 1, fontSize: 12, color: colors.onSurface },
  placeholder: { color: colors.onSurfaceVariant },
});
