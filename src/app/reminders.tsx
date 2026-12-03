import { AppText as Text, AppTextInput as TextInput } from '../ui/AppText';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { MaterialIconButton, MaterialOverlay } from '../ui/MaterialOverlay';
import { MaterialActionPage } from '../ui/MaterialActionPage';
import { MaterialButton } from '../ui/MaterialButton';
import { SecondaryBackButton } from '../ui/SecondaryBackButton';
import { MaterialSymbol } from '../ui/MaterialSymbol';
import { useNavigationLayout } from '../ui/OrganizerNavigation';
import { Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getAppSetting, getReminders, Reminder, removeReminder, saveReminder, setReminderCompleted, setReminderNotificationId } from '../data/database';
import { cancelReminderNotification, requestReminderPermission, scheduleReminderNotification } from '../data/notifications';
import { FilterRow, SearchInput } from '../ui/SearchFilters';
import { DateField, DateTimeFieldRow, TimeField } from '../ui/DateTimeFields';
import { materialType, materialStyles, pageMaxWidth, ThemeColors, useAppTheme } from '../ui/theme';
import { plainText, RichTextEditor, RichTextPreview } from '../ui/RichTextEditor';

type Category = Reminder['category'];
type Filter = 'all' | 'upcoming' | 'completed' | 'overdue';
const categories: Category[] = ['Ministry', 'Personal study', 'Return visit', 'Other'];
const dateKey = () => { const d = new Date(); return `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}-${`${d.getDate()}`.padStart(2, '0')}`; };
const timeKey = () => `${`${new Date().getHours()}`.padStart(2, '0')}:${`${new Date().getMinutes()}`.padStart(2, '0')}`;
const blank = () => ({ title: '', reminder_date: dateKey(), reminder_time: timeKey(), category: 'Ministry' as Category, details: '' });
const dateTime = (item: Pick<Reminder, 'reminder_date' | 'reminder_time'>) => new Date(`${item.reminder_date}T${item.reminder_time}:00`);
const isValidDateKey = (value: string) => { if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false; const [y, m, d] = value.split('-').map(Number); const date = new Date(y, m - 1, d); return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d; };
const dateLabel = (item: Pick<Reminder, 'reminder_date' | 'reminder_time'>) => { const [y, m, d] = item.reminder_date.split('-').map(Number); return `${new Date(y, m - 1, d).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })} · ${item.reminder_time}`; };

export default function RemindersScreen() {
  const { colors } = useAppTheme();
  const styles = createStyles(colors);
  const { contentWidth } = useNavigationLayout();
  const { fontScale } = useWindowDimensions();
  const filterColumns = Math.min(contentWidth, pageMaxWidth) >= 374 * Math.max(1, fontScale) ? 4 : 2;
  const [items, setItems] = useState<Reminder[]>([]);
  const [visible, setVisible] = useState(false);
  const [editing, setEditing] = useState<Reminder | null>(null);
  const [form, setForm] = useState(blank());
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('upcoming');
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const refresh = useCallback(async () => setItems(await getReminders()), []);
  useEffect(() => { refresh(); }, [refresh]);

  const filtered = useMemo(() => items.filter((item) => {
    const q = query.trim().toLocaleLowerCase();
    const matchesQuery = !q || [item.title, plainText(item.details), item.category].some((value) => value.toLocaleLowerCase().includes(q));
    const overdue = !item.completed && dateTime(item).getTime() < Date.now();
    const matchesFilter = filter === 'all' || (filter === 'completed' ? Boolean(item.completed) : filter === 'overdue' ? overdue : !item.completed && !overdue);
    return matchesQuery && matchesFilter;
  }), [items, query, filter]);
  const activeCount = items.filter((item) => !item.completed && dateTime(item).getTime() >= Date.now()).length;

  const openNew = () => { setEditing(null); setForm(blank()); setError(''); setVisible(true); };
  const openEdit = (item: Reminder) => { setEditing(item); setForm({ title: item.title, reminder_date: item.reminder_date, reminder_time: item.reminder_time, category: item.category, details: item.details }); setError(''); setVisible(true); };
  const save = async () => {
    if (!form.title.trim()) { setError('Enter a reminder title.'); return; }
    if (!isValidDateKey(form.reminder_date)) { setError('Choose a valid date.'); return; }
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(form.reminder_time)) { setError('Enter the time in 24-hour format, such as 09:30.'); return; }

    const previous = editing?.notification_id ?? '';
    if (previous) await cancelReminderNotification(previous);
    const saved = await saveReminder({ ...form, title: form.title.trim() }, editing?.id);
    if (saved) {
      await setReminderNotificationId(saved.id, '');
      const enabled = (await getAppSetting('reminder_notifications_enabled', '1')) === '1';
      if (Platform.OS === 'web') {
        setFeedback('Reminder saved. Device alerts are available in the mobile app.');
      } else if (enabled) {
        const permission = await requestReminderPermission();
        if (permission.granted && !saved.completed) {
          const id = await scheduleReminderNotification(saved);
          setFeedback(id ? 'Reminder and notification saved.' : 'Reminder saved. Its time has passed, so no notification was scheduled.');
        } else {
          await setReminderNotificationId(saved.id, '');
          setFeedback('Reminder saved. Allow notifications in Settings to receive alerts.');
        }
      } else {
        await setReminderNotificationId(saved.id, '');
        setFeedback('Reminder saved. Notifications are off in Settings.');
      }
    }
    setVisible(false); setForm(blank()); setEditing(null); setError(''); await refresh();
  };
  const toggleCompleted = async (item: Reminder) => {
    if (!item.completed && item.notification_id) await cancelReminderNotification(item.notification_id);
    const nextCompleted = !item.completed;
    await setReminderCompleted(item.id, nextCompleted);
    if (Platform.OS !== 'web' && !nextCompleted && (await getAppSetting('reminder_notifications_enabled', '1')) === '1') {
      const permission = (await requestReminderPermission()).granted;
      const updated = (await getReminders()).find((reminder) => reminder.id === item.id);
      if (permission && updated) await scheduleReminderNotification(updated);
    }
    await refresh();
  };
  const remove = async (item: Reminder) => { await cancelReminderNotification(item.notification_id); await removeReminder(item.id); await refresh(); };

  return <SafeAreaView style={styles.safe} edges={['top']}>
    <MaterialActionPage actionLabel="Add reminder" onAction={openNew} contentStyle={styles.content}>
      <View style={styles.header}><SecondaryBackButton /><View style={styles.headerBody}>
        <Text accessibilityRole="header" style={styles.heading}>Reminders</Text>
        <Text style={styles.subtitle}>Local alerts for important tasks.</Text>
      </View></View>
      <SearchInput value={query} onChangeText={setQuery} placeholder="Search reminders" />
      <FilterRow columns={filterColumns} options={[{ value: 'upcoming', label: 'Upcoming' }, { value: 'overdue', label: 'Overdue' }, { value: 'completed', label: 'Completed' }, { value: 'all', label: 'All' }]} value={filter} onChange={setFilter} />
      {feedback ? <Pressable onPress={() => setFeedback('')} style={styles.notice}><MaterialSymbol name="check_circle" size={17} color={colors.primary} /><Text style={styles.noticeText}>{feedback}</Text><MaterialSymbol name="close" size={16} color={colors.onSurfaceVariant} /></Pressable> : null}
      <View style={styles.summary}>
        <View style={styles.summaryIcon}><MaterialSymbol name="notifications" size={20} color={colors.primary} /></View>
        <Text style={styles.summaryLabel}>{activeCount} active {activeCount === 1 ? 'reminder' : 'reminders'}</Text>
      </View>
      <Text style={styles.section}>{filter === 'upcoming' ? 'Upcoming reminders' : filter === 'overdue' ? 'Overdue reminders' : filter === 'completed' ? 'Completed' : 'All reminders'}</Text>
      {filtered.length ? filtered.map((item) => {
        const overdue = !item.completed && dateTime(item).getTime() < Date.now();
        return <View key={item.id} style={styles.card}>
          <View style={styles.cardRow}>
            <Pressable accessibilityRole="checkbox" aria-checked={Boolean(item.completed)} accessibilityLabel={item.completed ? 'Mark as upcoming' : 'Mark as completed'} onPress={() => toggleCompleted(item)} style={[styles.check, Boolean(item.completed) && styles.checked]}><MaterialSymbol name={item.completed ? 'check' : 'radio_button_unchecked'} size={19} color={item.completed ? colors.onPrimary : colors.primary} /></Pressable>
            <Pressable onPress={() => openEdit(item)} style={styles.cardBody}><Text style={[styles.cardTitle, item.completed ? styles.strike : null]}>{item.title}</Text><Text style={[styles.date, overdue && styles.overdue]}>{dateLabel(item)}</Text><Text style={styles.meta}>{item.category}{item.notification_id ? ' · Alert scheduled' : ' · No alert'}</Text>{item.details ? <RichTextPreview value={item.details} style={styles.details} numberOfLines={2}/> : null}</Pressable>
          </View>
          <View style={styles.actions}><MaterialIconButton label="Edit reminder" icon="edit" onPress={() => openEdit(item)} /><MaterialIconButton label="Delete reminder" icon="delete" onPress={() => remove(item)} /></View>
        </View>;
      }) : <View style={styles.empty}><Text style={styles.emptyTitle}>{query ? 'No matches' : 'No reminders yet'}</Text><Text style={styles.meta}>{query ? 'Try another search or filter.' : 'Tap Add reminder to get started.'}</Text></View>}
    </MaterialActionPage>

    <MaterialOverlay
      visible={visible}
      onClose={() => setVisible(false)}
      title={editing ? 'Edit reminder' : 'New reminder'}
      actions={<MaterialButton label="Save reminder" onPress={save} />}>
      <Text style={styles.label}>Category</Text>
      <View style={styles.pills} accessibilityRole="radiogroup" accessibilityLabel="Reminder category">
        {categories.map((category) => {
          const selected = form.category === category;
          return <Pressable key={category} accessibilityRole="radio" aria-checked={selected}
            onPress={() => setForm({ ...form, category })} style={[styles.pill, selected && styles.pillActive]}>
            {selected && <MaterialSymbol name="check" size={16} color={colors.onSecondaryContainer} />}
            <Text style={[styles.pillText, selected && styles.pillTextActive]}>{category}</Text>
          </Pressable>;
        })}
      </View>
      <Text style={styles.label}>Title</Text><TextInput accessibilityLabel="Title" placeholder="Example: Visit Maria" placeholderTextColor={colors.onSurfaceVariant} value={form.title} onChangeText={(title) => setForm({ ...form, title })} style={styles.input} />
      <DateTimeFieldRow
        date={<DateField compact label="Date" value={form.reminder_date} onChange={(reminder_date) => setForm({ ...form, reminder_date })} />}
        time={<TimeField compact label="Time" value={form.reminder_time} onChange={(reminder_time) => setForm({ ...form, reminder_time })} />}
      />
      <RichTextEditor value={form.details} onChange={(details) => setForm({ ...form, details })} placeholder="Place, topic, or additional details" minHeight={92}/>
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
    </MaterialOverlay>
  </SafeAreaView>;
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  safe:{flex:1,backgroundColor:colors.background},
  content: materialStyles.page,
  header: { ...materialStyles.pageHeader, alignItems: 'flex-start' },
  headerBody: { flex: 1, minWidth: 0, paddingTop: 4 },
  heading: { ...materialStyles.headline, color: colors.onSurface },
  subtitle: { ...materialStyles.body, color: colors.onSurfaceVariant, marginTop: 4 },
  summary:{marginTop:4,padding:12,flexDirection:'row',alignItems:'center',gap:11,borderRadius:17,borderWidth:1,borderColor:colors.outlineVariant,backgroundColor:colors.surface},
  summaryIcon:{width:39,height:39,borderRadius:13,backgroundColor:colors.secondaryContainer,alignItems:'center',justifyContent:'center'},
  summaryLabel:{ ...materialType.titleMedium, flex:1, color:colors.onSurface },
  meta:{ ...materialType.bodySmall, color:colors.onSurfaceVariant,marginTop:3 },
  section:{ ...materialType.titleMedium, color:colors.onSurface,marginTop:18,marginBottom:8},
  notice:{flexDirection:'row',alignItems:'center',gap:7,padding:11,marginTop:10,borderRadius:13,backgroundColor:colors.secondaryContainer},
  noticeText:{flex:1,fontSize:11,color:colors.onSecondaryContainer,lineHeight:16},
  card:{paddingHorizontal:10,paddingTop:10,marginBottom:8,borderRadius:16,borderWidth:1,borderColor:colors.outlineVariant,backgroundColor:colors.surface},
  cardRow:{flexDirection:'row',alignItems:'flex-start',gap:10},
  check:{width:48,height:48,borderRadius:24,alignItems:'center',justifyContent:'center',backgroundColor:colors.secondaryContainer},
  checked:{backgroundColor:colors.primary},
  cardBody:{flex:1,minWidth:0,paddingTop:2},
  cardTitle:{ ...materialType.titleMedium, color:colors.onSurface },
  strike:{textDecorationLine:'line-through',color:colors.onSurfaceVariant},
  date:{fontSize:11,fontWeight:'700',color:colors.primary,marginTop:5},
  overdue:{color:colors.error},
  details:{fontSize:11,color:colors.onSurfaceVariant,marginTop:6,lineHeight:16},
  actions:{flexDirection:'row',justifyContent:'flex-end',gap:4},
  empty:{padding:21,alignItems:'center',gap:7,borderRadius:18,borderWidth:1,borderColor:colors.outlineVariant,backgroundColor:colors.surface},
  emptyTitle:{ ...materialType.titleMedium, color:colors.onSurface },






  label: { ...materialStyles.fieldLabel, color: colors.onSurface },
  pills:{flexDirection:'row',flexWrap:'wrap',gap:7},
  pill:{minHeight:48,minWidth:48,flexDirection:'row',alignItems:'center',gap:5,paddingVertical:8,paddingHorizontal:10,borderRadius: 8,backgroundColor:colors.background},
  pillActive:{backgroundColor:colors.secondaryContainer},
  pillText:{ ...materialType.labelLarge, color:colors.onSurfaceVariant },
  pillTextActive:{color:colors.onSecondaryContainer},
  input: { ...materialStyles.outlinedField, borderColor: colors.outline, color: colors.onSurface, backgroundColor: colors.surface },
  multiline:{height:70,textAlignVertical:'top',paddingTop:11},
  error:{color:colors.error,fontSize:12,marginTop:8},


});
