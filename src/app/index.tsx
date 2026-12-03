import { AppText as Text } from '../ui/AppText';
import { ComponentProps, useMemo, useState } from 'react';
import { Href, useRouter } from 'expo-router';
import { MaterialSymbol } from '../ui/MaterialSymbol';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTracker } from '../state/TrackerContext';
import { formatClock, formatDayLabel, formatDuration } from '../ui/format';
import { MaterialIconButton, MaterialOverlay } from '../ui/MaterialOverlay';
import { MaterialButton } from '../ui/MaterialButton';
import { CircularProgress } from '../ui/MaterialProgress';
import { materialType, materialStyles, ThemeColors, useAppTheme } from '../ui/theme';
import { useNavigationLayout } from '../ui/OrganizerNavigation';
import { localDateKey, ServiceSession } from '../data/database';
import { ProfileEditor, useProfile } from '../ui/ProfileEditor';

type IconName = ComponentProps<typeof MaterialSymbol>['name'];

const shortcuts: { href: Href; title: string; description: string; icon: IconName }[] = [
  { href: '/calendar', title: 'Calendar', description: 'Browse sessions by date', icon: 'calendar_today' },
  { href: '/reports', title: 'Reports', description: 'See your monthly totals', icon: 'bar_chart' },
  { href: '/reminders', title: 'Reminders', description: 'Plan your follow-ups', icon: 'notifications' },
];

const zeroCounts = { placements: 0, videos: 0, returnVisits: 0, bibleStudies: 0 };

function CountInput({ label, value, onChange }: { label: string; value: number; onChange: (next: number) => void }) {
  const { colors } = useAppTheme();
  const styles = createStyles(colors);
  return (
    <View style={styles.countInputRow}>
      <Text style={styles.countInputLabel}>{label}</Text>
      <View style={styles.stepper}>
        <Pressable accessibilityLabel={`Decrease ${label}`} onPress={() => onChange(Math.max(0, value - 1))} style={styles.stepperButton}><MaterialSymbol name="remove" size={18} color={colors.onSurface} /></Pressable>
        <Text style={styles.stepperValue}>{value}</Text>
        <Pressable accessibilityLabel={`Increase ${label}`} onPress={() => onChange(value + 1)} style={styles.stepperButton}><MaterialSymbol name="add" size={18} color={colors.onSurface} /></Pressable>
      </View>
    </View>
  );
}

function SessionRow({ session }: { session: ServiceSession }) {
  const { colors } = useAppTheme();
  const styles = createStyles(colors);
  const count = session.placements + session.videos + session.return_visits + session.bible_studies;
  return (
    <View style={styles.sessionRow}>
      <View style={styles.sessionIcon}><MaterialSymbol name="history" size={18} color={colors.primary} /></View>
      <View style={styles.sessionInfo}>
        <Text style={styles.sessionDate}>{formatDayLabel(session.service_date)}</Text>
        <Text style={styles.sessionMeta}>{count ? `${session.placements} placement${session.placements === 1 ? '' : 's'} · ${session.return_visits} return visit${session.return_visits === 1 ? '' : 's'}` : 'Field service session'}</Text>
      </View>
      <Text style={styles.sessionDuration}>{formatDuration(session.duration_seconds)}</Text>
    </View>
  );
}

export default function HomeScreen() {
  const { colors } = useAppTheme();
  const styles = createStyles(colors);
  const { sessions, elapsedSeconds, isRunning, loadStatus, retryLoad, start, pause, finish, clearSessions } = useTracker();
  const router = useRouter();
  const { layout, contentWidth } = useNavigationLayout();
  const wide = layout === 'drawer';
  const columns = contentWidth >= 720;
  const [logVisible, setLogVisible] = useState(false);
  const [activityVisible, setActivityVisible] = useState(false);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [clearError, setClearError] = useState('');
  const closeClearConfirm = () => { if (!clearing) setClearConfirmOpen(false); };
  const confirmClear = async () => {
    if (clearing) return;
    setClearing(true);
    try {
      await clearSessions();
      setClearConfirmOpen(false);
    } catch {
      setClearError('Could not clear your activity. Try again.');
    } finally {
      setClearing(false);
    }
  };
  const [counts, setCounts] = useState(zeroCounts);
  const { profile, ready: profileReady, setProfile } = useProfile();
  const [profileOpen, setProfileOpen] = useState(false);
  const profileName = profile.name.trim();
  const today = localDateKey();
  const todaySessions = useMemo(() => sessions.filter((session) => session.service_date === today), [sessions, today]);
  const recentSessions = sessions.slice(0, 4);
  const todaySeconds = todaySessions.reduce((sum, session) => sum + session.duration_seconds, 0) + (isRunning ? elapsedSeconds : 0);
  const dateLabel = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  const todayPlacements = todaySessions.reduce((sum, session) => sum + session.placements, 0);

  const saveLog = async () => {
    await finish(counts);
    setCounts(zeroCounts);
    setLogVisible(false);
  };

  const timerAction = async () => {
    if (isRunning) await pause();
    else await start();
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.appBar}>
        <View style={styles.appBarContent}>
          <View style={styles.appBarTitle}>
            {!wide && <Image source={require('../../assets/favicon.png')} style={styles.brandMark} resizeMode="contain" />}
            <Text accessibilityRole="header" style={styles.appBarLabel}>{wide ? 'Home' : 'JW Organizer'}</Text>
          </View>
          <View style={styles.appBarActions}>
            {wide && <View style={styles.dateChip}><MaterialSymbol name="event" size={16} color={colors.primary} /><Text style={styles.dateLabel}>{dateLabel}</Text></View>}
            <Pressable accessibilityRole="button" accessibilityLabel="Open reminders" onPress={() => router.push('/reminders')} style={styles.toolbarButton}>
              <MaterialSymbol name="notifications" size={23} color={colors.onSurfaceVariant} />
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Edit profile" disabled={!profileReady} onPress={() => setProfileOpen(true)} style={styles.avatar}>
              {profile.photo ? <Image source={{ uri: profile.photo }} style={styles.avatarImage} /> : profileName ?
                <Text style={styles.avatarText}>{Array.from(profileName)[0]?.toLocaleUpperCase()}</Text> :
                <MaterialSymbol name="person" size={22} color={colors.onPrimaryContainer} />}
            </Pressable>
          </View>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.content, columns && styles.contentWide]}>
        <View style={styles.greetingBlock}>
          {!wide && <Text style={styles.mobileDate}>{dateLabel}</Text>}
          <Text accessibilityRole="header" style={[styles.greeting, columns && styles.greetingWide]}>{profileName ? `Good day, ${profileName}` : 'Good day'}</Text>
          <Text style={styles.subtitle}>Keep track of your ministry, plans, and notes.</Text>
        </View>

        <View style={[styles.dashboard, columns && styles.dashboardColumns]}>
          <View style={[styles.dashboardColumn, columns && styles.mainColumnWide]}>
            <View style={styles.timerCard}>
              <View pointerEvents="none" style={[styles.timerArtwork, columns && styles.timerArtworkWide]}>
                <View style={styles.timerOuterRing}>
                  <View style={styles.timerInnerRing}>
                    <View style={styles.timerArtCenter}>
                      <MaterialSymbol name="timer" size={columns ? 68 : 42} color={colors.primary} />
                    </View>
                  </View>
                </View>
              </View>
              <Text style={styles.timerTitle}>Field service timer</Text>
              <Text style={[styles.timerValue, columns && styles.timerValueWide]} numberOfLines={1} adjustsFontSizeToFit>{formatClock(elapsedSeconds)}</Text>
              <Text style={styles.timerHint}>{isRunning ? 'Timer running' : elapsedSeconds ? 'Timer paused' : 'Ready to begin'}</Text>
              <View style={styles.timerActions}>
                <MaterialButton
                  label={isRunning ? 'Pause' : elapsedSeconds ? 'Resume' : 'Start timer'}
                  icon={isRunning ? 'pause' : 'play_arrow'}
                  disabled={loadStatus !== 'ready'}
                  onPress={timerAction}
                />
                {(isRunning || elapsedSeconds > 0) && <MaterialButton label="Finish" variant="tonal" icon="stop" onPress={async () => {
                  if (isRunning) await pause();
                  setCounts(zeroCounts);
                  setLogVisible(true);
                }} />}
              </View>
            </View>

            <View>
              <View style={styles.sectionHeader}>
                <Text accessibilityRole="header" style={styles.sectionTitle}>Today's overview</Text>
              </View>
              <View style={styles.statsStrip}>
                {([
                  { icon: 'schedule', label: 'Time logged', value: formatDuration(todaySeconds), background: colors.primaryContainer, foreground: colors.onPrimaryContainer },
                  { icon: 'task_alt', label: 'Sessions', value: todaySessions.length, background: colors.secondaryContainer, foreground: colors.onSecondaryContainer },
                  { icon: 'library_books', label: 'Placements', value: todayPlacements, background: colors.tertiaryContainer, foreground: colors.onTertiaryContainer },
                ] as const).map(({ icon, label, value, background, foreground }) => (
                  <View key={label} style={styles.statItem}>
                    <View style={[styles.statIcon, { backgroundColor: background }]}><MaterialSymbol name={icon} size={19} color={foreground} /></View>
                    <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
                    <Text style={styles.statLabel}>{label}</Text>
                  </View>
                ))}
              </View>
            </View>
          </View>

          <View style={[styles.dashboardColumn, columns && styles.sideColumnWide]}>
            <View>
              <View style={styles.sectionHeader}><Text accessibilityRole="header" style={styles.sectionTitle}>Quick access</Text></View>
              <View style={styles.shortcutCard}>
                {shortcuts.map(({ href, title, description, icon }, index) => (
                  <Pressable key={title} accessibilityRole="button" accessibilityLabel={title} onPress={() => router.push(href)} style={({ pressed }) => [
                    styles.shortcut,
                    index > 0 && styles.shortcutDivider,
                    (pressed) && { backgroundColor: colors.surfaceContainerLow },
                  ]}>
                    <View style={styles.shortcutIcon}><MaterialSymbol name={icon} size={20} color={colors.primary} /></View>
                    <View style={styles.sessionInfo}><Text style={styles.shortcutTitle}>{title}</Text><Text style={styles.shortcutDescription}>{description}</Text></View>
                    <MaterialSymbol name="chevron_right" size={21} color={colors.onSurfaceVariant} />
                  </Pressable>
                ))}
              </View>
            </View>

            <View>
              <View style={styles.sectionHeader}>
                <Text accessibilityRole="header" style={styles.sectionTitle}>Recent activity</Text>
                <Pressable accessibilityRole="button" onPress={() => setActivityVisible(true)} style={styles.sectionAction}>
                  <Text style={styles.sectionLink}>View all</Text>
                  <MaterialSymbol name="arrow_forward" size={16} color={colors.primary} />
                </Pressable>
              </View>
              {recentSessions.length ? (
                <View style={styles.sessionList}>{recentSessions.map((session) => <SessionRow key={session.id} session={session} />)}</View>
              ) : (
                <View style={styles.emptyActivity}>
                  {loadStatus === 'loading' && <CircularProgress label="Loading recent activity" />}
                  {loadStatus === 'ready' && <>
                    <Text style={styles.emptyTitle}>No sessions yet</Text>
                    <Text style={styles.emptyText}>Your field service sessions will appear here.</Text>
                  </>}
                  {loadStatus === 'loading' && <Text style={styles.emptyTitle}>Loading your data…</Text>}
                  {loadStatus === 'error' && <>
                    <Text accessibilityRole="alert" style={styles.emptyTitle}>Could not load your saved sessions</Text>
                    <MaterialButton variant="text" label="Try again" onPress={retryLoad} />
                  </>}
                </View>
              )}
            </View>
          </View>
        </View>
      </ScrollView>

      {profileOpen && <ProfileEditor profile={profile} onClose={() => setProfileOpen(false)}
        onSave={(next) => { setProfile(next); setProfileOpen(false); }} />}
      <MaterialOverlay visible={logVisible} onClose={() => setLogVisible(false)} title="Log session"
        subtitle={`${formatClock(elapsedSeconds)} · ${new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}`}
        closeLabel="Close log session" actions={<MaterialButton label="Save session" onPress={saveLog} />}>
        <Text style={styles.formIntro}>Enter the totals for this session.</Text>
        <CountInput label="Placements" value={counts.placements} onChange={(placements) => setCounts({ ...counts, placements })} />
        <CountInput label="Video showings" value={counts.videos} onChange={(videos) => setCounts({ ...counts, videos })} />
        <CountInput label="Return visits" value={counts.returnVisits} onChange={(returnVisits) => setCounts({ ...counts, returnVisits })} />
        <CountInput label="Bible studies" value={counts.bibleStudies} onChange={(bibleStudies) => setCounts({ ...counts, bibleStudies })} />
      </MaterialOverlay>

      <MaterialOverlay
        visible={activityVisible}
        variant={clearConfirmOpen ? 'dialog' : 'sheet'}
        title={clearConfirmOpen ? 'Clear activity?' : 'All activity'}
        subtitle={clearConfirmOpen ? undefined : `${sessions.length} saved ${sessions.length === 1 ? 'session' : 'sessions'}`}
        closeLabel="Close activity"
        onClose={clearConfirmOpen ? closeClearConfirm : () => setActivityVisible(false)}
        icon={clearConfirmOpen ? 'delete' : undefined}
        headerAction={!clearConfirmOpen && <MaterialIconButton label="Clear recent activities" icon="delete"
          disabled={!sessions.length} onPress={() => { setClearError(''); setClearConfirmOpen(true); }} />}
        actions={clearConfirmOpen && <>
          <MaterialButton label="Cancel" variant="text" disabled={clearing} onPress={closeClearConfirm} />
          <MaterialButton label={clearing ? 'Clearing…' : 'Clear'} variant="destructive" disabled={clearing} onPress={confirmClear} />
        </>}>
        {clearConfirmOpen ? <>
          <Text style={styles.dialogMessage}>This will permanently remove all saved field service sessions from this device.</Text>
          {clearError && <Text accessibilityRole="alert" style={styles.dialogError}>{clearError}</Text>}
        </> : <>
          {sessions.length ? sessions.map((session) => <SessionRow key={session.id} session={session} />) :
            <View style={styles.activityEmpty}>
              <Text style={styles.emptyTitle}>No activity yet</Text>
              <Text style={styles.emptyText}>Your sessions will appear here after you log them.</Text>
            </View>}
        </>}
      </MaterialOverlay>
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  appBar: { borderBottomWidth: 1, borderColor: colors.outlineVariant, backgroundColor: colors.surface },
  appBarContent: { width: '100%', maxWidth: 1250, alignSelf: 'center', minHeight: 72, paddingHorizontal: 26, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  appBarTitle: { flexDirection: 'row', gap: 10, alignItems: 'center', flexShrink: 1 },
  brandMark: { width: 33, height: 33 },
  appBarLabel: { ...materialType.titleLarge, color: colors.onSurface },
  appBarActions: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  dateChip: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.surfaceContainerLow, paddingHorizontal: 13, minHeight: 36, borderRadius: 20 },
  dateLabel: { color: colors.onSurfaceVariant, fontSize: 13, fontWeight: '500' },
  toolbarButton: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  avatar: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primaryContainer, overflow: 'hidden' },
  avatarImage: { width: '100%', height: '100%' },
  avatarText: { color: colors.onPrimaryContainer, fontSize: 17, fontWeight: '700' },
  content: { ...materialStyles.page, maxWidth: 720, paddingTop: 28 },
  contentWide: { maxWidth: 1250, paddingHorizontal: 38, paddingTop: 34 },
  greetingBlock: { marginBottom: 26 },
  mobileDate: { color: colors.primary, fontSize: 13, fontWeight: '600', marginBottom: 6 },
  greeting: { ...materialStyles.headline, color: colors.onSurface, fontWeight: '600', fontSize: 38, lineHeight: 46 },
  greetingWide: { fontSize: 49, lineHeight: 56, letterSpacing: -1.5 },
  subtitle: { ...materialType.bodyMedium, color: colors.onSurfaceVariant, marginTop: 6 },
  dashboard: { gap: 26 },
  dashboardColumns: { flexDirection: 'row', alignItems: 'flex-start', gap: 24 },
  dashboardColumn: { minWidth: 0, gap: 26 },
  mainColumnWide: { flex: 1.68 },
  sideColumnWide: { flex: 1 },
  timerCard: { backgroundColor: colors.primaryContainer, borderRadius: 28, padding: 19, overflow: 'hidden' },
  timerTitle: { ...materialType.titleMedium, color: colors.onPrimaryContainer },
  timerValue: { fontSize: 43, lineHeight: 52, letterSpacing: -1.35, color: colors.onPrimaryContainer, fontWeight: '600', marginTop: 16, fontVariant: ['tabular-nums'], maxWidth: '80%' },
  timerValueWide: { fontSize: 65, lineHeight: 74, letterSpacing: -2.5, maxWidth: '74%' },
  timerHint: { color: colors.onPrimaryContainer, opacity: 0.78, fontSize: 14, marginTop: 2 },
  timerActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 23 },
  timerArtwork: { position: 'absolute', right: -44, top: 24, width: 179, height: 179, opacity: 0.73 },
  timerArtworkWide: { right: -43, top: -10, width: 278, height: 278 },
  timerOuterRing: { flex: 1, borderWidth: 1, borderColor: colors.primary + '30', borderRadius: 150, padding: '10%' },
  timerInnerRing: { flex: 1, borderWidth: 1, borderColor: colors.primary + '38', borderRadius: 130, padding: '16%' },
  timerArtCenter: { flex: 1, borderRadius: 100, backgroundColor: colors.primary + '18', alignItems: 'center', justifyContent: 'center' },
  sectionHeader: { minHeight: 32, marginBottom: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  sectionTitle: { ...materialType.titleLarge, color: colors.onSurface, flexShrink: 1 },
  sectionAction: { flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 48 },
  sectionLink: { ...materialType.labelLarge, color: colors.primary },
  statsStrip: { flexDirection: 'row', gap: 8 },
  statItem: { flex: 1, minWidth: 0, paddingHorizontal: 10, paddingVertical: 12, backgroundColor: colors.surfaceContainerLow, borderWidth: 1, borderColor: colors.outlineVariant, borderRadius: 18 },
  statIcon: { width: 35, height: 35, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  statValue: { color: colors.onSurface, fontSize: 22, lineHeight: 27, fontWeight: '700', letterSpacing: -0.45 },
  statLabel: { ...materialType.bodySmall, color: colors.onSurfaceVariant, marginTop: 3 },
  shortcutCard: { borderWidth: 1, borderColor: colors.outlineVariant, backgroundColor: colors.surfaceContainerLow, borderRadius: 20, overflow: 'hidden' },
  shortcut: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 11, paddingVertical: 10, minHeight: 62 },
  shortcutDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.outlineVariant },
  shortcutIcon: { width: 40, height: 40, borderRadius: 13, backgroundColor: colors.surfaceContainer, alignItems: 'center', justifyContent: 'center' },
  shortcutTitle: { ...materialType.titleSmall, color: colors.onSurface },
  shortcutDescription: { ...materialType.bodySmall, color: colors.onSurfaceVariant, marginTop: 2 },
  sessionList: { backgroundColor: colors.surfaceContainerLow, borderRadius: 18, borderWidth: 1, borderColor: colors.outlineVariant, paddingHorizontal: 14 },
  sessionRow: { flexDirection: 'row', alignItems: 'center', minHeight: 60, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.outlineVariant },
  sessionIcon: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.secondaryContainer, alignItems: 'center', justifyContent: 'center', marginRight: 11 },
  sessionInfo: { flex: 1 },
  sessionDate: { color: colors.onSurface, fontSize: 13, fontWeight: '600', textTransform: 'capitalize' },
  sessionMeta: { color: colors.onSurfaceVariant, fontSize: 11, marginTop: 3 },
  sessionDuration: { color: colors.onSurface, fontSize: 12, fontWeight: '600' },
  emptyActivity: { gap: 6, minHeight: 128, justifyContent: 'center', padding: 16, backgroundColor: colors.surfaceContainerLow, borderRadius: 20, borderWidth: 1, borderColor: colors.outlineVariant, alignItems: 'center' },
  emptyTitle: { ...materialType.titleMedium, color: colors.onSurface },
  emptyText: { ...materialType.bodyMedium, color: colors.onSurfaceVariant, textAlign: 'center' },
  activityEmpty: { alignItems: 'center', padding: 28, gap: 7 },
  dialogMessage: { ...materialStyles.body, color: colors.onSurfaceVariant },
  dialogError: { ...materialStyles.body, marginTop: 8, color: colors.error },
  formIntro: { fontSize: 13, color: colors.onSurfaceVariant, marginTop: 21, marginBottom: 9 },
  countInputRow: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.outlineVariant },
  countInputLabel: { flexShrink: 1, paddingEnd: 8, color: colors.onSurface, fontSize: 14 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 13 },
  stepperButton: { height: 48, width: 48, borderRadius: 24, borderWidth: 1, borderColor: colors.outlineVariant, alignItems: 'center', justifyContent: 'center' },
  stepperValue: { width: 22, textAlign: 'center', color: colors.onSurface, fontSize: 14, fontWeight: '600' },
});
