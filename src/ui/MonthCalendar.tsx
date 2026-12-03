import { Pressable, StyleSheet, View } from 'react-native';
import { localDateKey } from '../data/database';
import { AppText as Text } from './AppText';
import { MaterialIconButton } from './MaterialOverlay';
import { materialType, ThemeColors, useAppTheme } from './theme';

const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const monthFormat = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' });
const dateFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'full' });

type Props = {
  month: Date;
  selectedDate: string;
  onSelectDate: (key: string) => void;
  onChangeMonth: (month: Date) => void;
  markedDates: ReadonlySet<string>;
  showToday?: boolean;
};

export function MonthCalendar({ month, selectedDate, onSelectDate, onChangeMonth, markedDates, showToday }: Props) {
  const { colors } = useAppTheme();
  const styles = createStyles(colors);
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const offset = (new Date(year, monthIndex, 1).getDay() + 6) % weekdays.length;
  const lastDay = new Date(year, monthIndex + 1, 0).getDate();
  const weekCount = Math.ceil((offset + lastDay) / weekdays.length);
  const today = localDateKey();

  return <>
    <View style={styles.header}>
      <MaterialIconButton label="Previous month" icon="chevron_left" onPress={() => onChangeMonth(new Date(year, monthIndex - 1, 1))} />
      <Text style={styles.month}>{monthFormat.format(month)}</Text>
      <MaterialIconButton label="Next month" icon="chevron_right" onPress={() => onChangeMonth(new Date(year, monthIndex + 1, 1))} />
    </View>
    <View style={styles.row}>
      {weekdays.map((day) => <View key={day} style={styles.column}>
        <Text accessibilityLabel={day} style={styles.weekday}>{day[0]}</Text>
      </View>)}
    </View>
    {Array.from({ length: weekCount }, (_, week) => <View key={week} style={styles.row}>
      {weekdays.map((weekday, column) => {
        const day = week * weekdays.length + column - offset + 1;
        if (day < 1 || day > lastDay) return <View key={weekday} style={styles.column} />;

        const date = new Date(year, monthIndex, day);
        const key = localDateKey(date);
        const selected = selectedDate === key;
        const isToday = showToday && key === today && !selected;
        return <Pressable key={weekday} style={[styles.column, styles.day]} accessibilityRole="button"
          accessibilityLabel={dateFormat.format(date)} accessibilityState={{ selected }} onPress={() => onSelectDate(key)}>
          <View style={[styles.circle, selected && styles.selected, isToday && styles.today]}>
            <Text style={[styles.dayText, selected && styles.selectedText, isToday && styles.todayText]}>{day}</Text>
          </View>
          <View style={[styles.dot, markedDates.has(key) && styles.marked]} />
        </Pressable>;
      })}
    </View>)}
  </>;
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  header: { flexDirection: 'row', minHeight: 48, alignItems: 'center' },
  month: { ...materialType.titleMedium, flex: 1, textAlign: 'center', color: colors.onSurface },
  row: { flexDirection: 'row' },
  column: { flex: 1, minWidth: 0, alignItems: 'center', justifyContent: 'center' },
  weekday: { ...materialType.labelMedium, color: colors.onSurfaceVariant, paddingVertical: 4, textAlign: 'center' },
  day: { minHeight: 48 },
  circle: { minWidth: 28, maxWidth: '100%', minHeight: 28, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  selected: { backgroundColor: colors.primary },
  today: { borderWidth: 1, borderColor: colors.primary },
  dayText: { ...materialType.bodySmall, color: colors.onSurface, textAlign: 'center' },
  selectedText: { fontWeight: '700', color: colors.onPrimary },
  todayText: { fontWeight: '700', color: colors.primary },
  dot: { width: 4, height: 4, borderRadius: 2, marginTop: 2 },
  marked: { backgroundColor: colors.tertiary },
});
