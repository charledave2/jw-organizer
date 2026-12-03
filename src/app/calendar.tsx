import { MonthCalendar } from '../ui/MonthCalendar';
import { AppText as Text } from '../ui/AppText';
import { useMemo, useState } from 'react';
import { SecondaryBackButton } from '../ui/SecondaryBackButton';
import { MaterialSymbol } from '../ui/MaterialSymbol';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { localDateKey, ServiceSession } from '../data/database';
import { useTracker } from '../state/TrackerContext';
import { formatDayLabel, formatDuration } from '../ui/format';
import { materialType, materialStyles, ThemeColors, useAppTheme } from '../ui/theme';

export default function CalendarScreen() {
  const { colors } = useAppTheme();
  const styles = createStyles(colors);
  const { sessions } = useTracker();
  const [visibleMonth, setVisibleMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState(localDateKey());
  const byDate = useMemo(() => sessions.reduce<Record<string, ServiceSession[]>>((map, session) => {
    map[session.service_date] = [...(map[session.service_date] ?? []), session];
    return map;
  }, {}), [sessions]);
  const selectedSessions = byDate[selectedDate] ?? [];
  const selectedTotal = selectedSessions.reduce((sum, item) => sum + item.duration_seconds, 0);
  const moveMonth = (next: Date) => {
    setVisibleMonth(next);
    setSelectedDate(localDateKey(next));
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}><SecondaryBackButton /><Text accessibilityRole="header" style={[styles.heading, { flex: 1 }]}>Calendar</Text><Pressable accessibilityRole="button" accessibilityLabel="Go to today" onPress={() => { setVisibleMonth(new Date(new Date().getFullYear(), new Date().getMonth(), 1)); setSelectedDate(localDateKey()); }} style={styles.todayButton}><Text style={styles.todayText}>Today</Text></Pressable></View>
        <View style={styles.calendarCard}>
          <MonthCalendar month={visibleMonth} selectedDate={selectedDate} onSelectDate={setSelectedDate}
            onChangeMonth={moveMonth} markedDates={new Set(Object.keys(byDate))} showToday />
          <View style={styles.legend}><View style={styles.legendDot} /><Text style={styles.legendText}>May activity</Text></View>
        </View>

        <View style={styles.daySummaryHeader}><View><Text style={styles.daySummaryTitle}>{formatDayLabel(selectedDate)}</Text><Text style={styles.daySummaryCaption}>{selectedSessions.length ? `${selectedSessions.length} session${selectedSessions.length === 1 ? '' : 's'} · ${formatDuration(selectedTotal)}` : 'No activity recorded'}</Text></View></View>
        {selectedSessions.length ? selectedSessions.map((item) => <View key={item.id} style={styles.sessionCard}><View style={styles.sessionIcon}><MaterialSymbol name="eco" size={18} color={colors.primary} /></View><View style={{ flex: 1 }}><Text style={styles.sessionTitle}>Field service</Text><Text style={styles.sessionMeta}>{item.placements} placements · {item.return_visits} return visits</Text></View><Text style={styles.sessionDuration}>{formatDuration(item.duration_seconds)}</Text></View>) : <View style={styles.emptyCard}><Text style={styles.emptyText}>Nothing has been logged for this day yet.</Text></View>}
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: materialStyles.page,
  header: materialStyles.pageHeader,
  heading: { ...materialStyles.headline, color: colors.onSurface },
  todayButton: { paddingHorizontal: 13, minHeight: 48, justifyContent: 'center', borderRadius: 14, backgroundColor: colors.secondaryContainer },
  todayText: { ...materialType.labelLarge, color: colors.onSecondaryContainer },
  calendarCard: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.outlineVariant, borderRadius: 22, paddingHorizontal: 12, paddingTop: 8, paddingBottom: 10, marginTop: 12 },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8, justifyContent: 'center' },
  legendDot: { backgroundColor: colors.tertiary, height: 5, width: 5, borderRadius: 3 },
  legendText: { fontSize: 10, color: colors.onSurfaceVariant },
  daySummaryHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 27, marginBottom: 13 },
  daySummaryTitle: { ...materialType.titleMedium, color: colors.onSurface, textTransform: 'capitalize' },
  daySummaryCaption: { color: colors.onSurfaceVariant, fontSize: 12, marginTop: 4, textTransform: 'capitalize' },
  sessionCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.outlineVariant, borderRadius: 17, padding: 12, marginBottom: 8 },
  sessionIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.secondaryContainer, alignItems: 'center', justifyContent: 'center', marginRight: 11 },
  sessionTitle: { fontSize: 13, fontWeight: '600', color: colors.onSurface },
  sessionMeta: { fontSize: 11, color: colors.onSurfaceVariant, marginTop: 4 },
  sessionDuration: { fontSize: 12, color: colors.onSurface, fontWeight: '600' },
  emptyCard: { minHeight: 86, padding: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.outlineVariant, borderRadius: 17, alignItems: 'center', justifyContent: 'center', gap: 7 },
  emptyText: { ...materialType.bodyMedium, textAlign: 'center', color: colors.onSurfaceVariant },
});
