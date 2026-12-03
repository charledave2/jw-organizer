import { AppText as Text } from '../ui/AppText';
import { useMemo, useState } from 'react';
import { SecondaryBackButton } from '../ui/SecondaryBackButton';
import { MaterialIconButton } from '../ui/MaterialOverlay';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTracker } from '../state/TrackerContext';
import { formatDuration } from '../ui/format';
import { materialType, materialStyles, ThemeColors, useAppTheme } from '../ui/theme';

function MetricRow({ label, value }: { label: string; value: string }) {
  const { colors } = useAppTheme();
  const styles = createStyles(colors);
  return <View style={styles.metricRow}><Text style={styles.metricLabel}>{label}</Text><Text style={styles.metricValue}>{value}</Text></View>;
}

export default function ReportsScreen() {
  const { colors } = useAppTheme();
  const styles = createStyles(colors);
  const { sessions } = useTracker();
  const [monthOffset, setMonthOffset] = useState(0);
  const selectedMonth = new Date(new Date().getFullYear(), new Date().getMonth() + monthOffset, 1);
  const monthName = selectedMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const monthSessions = useMemo(() => sessions.filter((session) => {
    const day = new Date(`${session.service_date}T12:00:00`);
    return day.getFullYear() === selectedMonth.getFullYear() && day.getMonth() === selectedMonth.getMonth();
  }), [sessions, selectedMonth.getFullYear(), selectedMonth.getMonth()]);
  const totals = monthSessions.reduce((result, item) => ({
    seconds: result.seconds + item.duration_seconds,
    placements: result.placements + item.placements,
    videos: result.videos + item.videos,
    returnVisits: result.returnVisits + item.return_visits,
    bibleStudies: result.bibleStudies + item.bible_studies,
  }), { seconds: 0, placements: 0, videos: 0, returnVisits: 0, bibleStudies: 0 });

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}><SecondaryBackButton /><Text accessibilityRole="header" style={[styles.heading, { flex: 1 }]}>Report</Text></View>
        <View style={styles.monthSelector}><MaterialIconButton label="Previous month" icon="chevron_left" onPress={() => setMonthOffset(monthOffset - 1)} /><Text style={styles.monthLabel}>{monthName}</Text><MaterialIconButton label="Next month" icon="chevron_right" onPress={() => setMonthOffset(monthOffset + 1)} /></View>
        <View style={styles.heroCard}>
          <Text style={styles.heroEyebrow}>KABUUANG ORAS</Text>
          <Text style={styles.heroValue}>{formatDuration(totals.seconds)}</Text>
          <Text style={styles.heroCaption}>{monthSessions.length} service session{monthSessions.length === 1 ? '' : 's'} ngayong buwan</Text>
        </View>

        <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Activity</Text><Text style={styles.privateLabel}>THIS MONTH</Text></View>
        <View style={styles.metricsCard}>
          <MetricRow label="Placements" value={`${totals.placements}`} />
          <View style={styles.divider} />
          <MetricRow label="Video showings" value={`${totals.videos}`} />
          <View style={styles.divider} />
          <MetricRow label="Return visits" value={`${totals.returnVisits}`} />
          <View style={styles.divider} />
          <MetricRow label="Bible studies" value={`${totals.bibleStudies}`} />
        </View>

        <Text style={styles.noteText}>This report is based on the sessions you logged.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: materialStyles.page,
  header: materialStyles.pageHeader,
  heading: { ...materialStyles.headline, color: colors.onSurface },
  monthSelector: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, marginTop: 12, marginBottom: 15 },
  monthLabel: { ...materialType.titleMedium, color: colors.onSurface, textTransform: 'capitalize', minWidth: 130, textAlign: 'center' },
  heroCard: { backgroundColor: colors.primaryContainer, borderRadius: 28, padding: 18 },
  heroEyebrow: { fontSize: 10, color: colors.onPrimaryContainer, letterSpacing: 1.2, fontWeight: '700' },
  heroValue: { fontSize: 34, fontWeight: '700', color: colors.onPrimaryContainer, letterSpacing: -0.8, marginTop: 12 },
  heroCaption: { fontSize: 12, color: colors.onPrimaryContainer, marginTop: 3 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 27, marginBottom: 11 },
  sectionTitle: { ...materialType.titleLarge, color: colors.onSurface },
  privateLabel: { color: colors.onSurfaceVariant, fontSize: 9, fontWeight: '700', letterSpacing: 1 },
  metricsCard: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.outlineVariant, borderRadius: 19, paddingHorizontal: 13 },
  metricRow: { minHeight: 52, flexDirection: 'row', alignItems: 'center' },
  metricLabel: { ...materialType.bodyMedium, flex: 1, color: colors.onSurface },
  metricValue: { color: colors.onSurface, fontSize: 15, fontWeight: '700' },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.outlineVariant },
  noteText: { marginTop: 15, paddingHorizontal: 2, color: colors.onSurfaceVariant, fontSize: 11, lineHeight: 16 },
});
