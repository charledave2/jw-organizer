import { MonthCalendar } from '../ui/MonthCalendar';
import { AppText as Text, AppTextInput as TextInput } from '../ui/AppText';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { MaterialIconButton, MaterialOverlay } from '../ui/MaterialOverlay';
import { MaterialActionPage } from '../ui/MaterialActionPage';
import { MaterialButton } from '../ui/MaterialButton';
import { MaterialSegments } from '../ui/MaterialSelection';
import { MaterialSymbol } from '../ui/MaterialSymbol';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getAppSetting, getPlanItems, PlanItem, removePlanItem, savePlanItem, setAppSetting, togglePlanItem } from '../data/database';
import { materialType, materialStyles, ThemeColors, useAppTheme } from '../ui/theme';
import { SearchInput } from '../ui/SearchFilters';
import { DateField, DateTimeFieldRow } from '../ui/DateTimeFields';
import { plainText, RichTextEditor, RichTextPreview } from '../ui/RichTextEditor';

type PersonalSection = 'Bible reading plan' | 'Personal study';
const week = [{ key: 0, label: 'S', full: 'Sunday' }, { key: 1, label: 'M', full: 'Monday' }, { key: 2, label: 'T', full: 'Tuesday' }, { key: 3, label: 'W', full: 'Wednesday' }, { key: 4, label: 'T', full: 'Thursday' }, { key: 5, label: 'F', full: 'Friday' }, { key: 6, label: 'S', full: 'Saturday' }];
const todayKey = () => { const d = new Date(); return `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}-${`${d.getDate()}`.padStart(2, '0')}`; };
const dateLabel = (key: string) => { if (!key) return ''; const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }); };
const blank = (date: string, section: PersonalSection) => ({ title: '', plan_date: date, plan_time: '', category: (section === 'Bible reading plan' ? 'Bible reading' : 'Personal study') as PlanItem['category'], notes: '' });

export default function PersonalScreen() {
  const { colors } = useAppTheme();
  const styles = createStyles(colors);
  const [section, setSection] = useState<PersonalSection>('Bible reading plan');
  const [items, setItems] = useState<PlanItem[]>([]);
  const [visible, setVisible] = useState(false);
  const [form, setForm] = useState(blank(todayKey(), 'Bible reading plan'));
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [selectedDate, setSelectedDate] = useState(todayKey());
  const [visibleMonth, setVisibleMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [studyDays, setStudyDays] = useState<number[]>([1, 3, 6]);
  const refresh = useCallback(async () => setItems(await getPlanItems()), []);
  useEffect(() => { refresh(); getAppSetting('personal_study_days', '[1,3,6]').then((value) => { try { setStudyDays(JSON.parse(value)); } catch { setStudyDays([1, 3, 6]); } }); }, [refresh]);
  const sectionItems = useMemo(() => items.filter((item) => item.category === (section === 'Bible reading plan' ? 'Bible reading' : 'Personal study')), [items, section]);
  const selectedItems = sectionItems.filter((item) => item.plan_date === selectedDate && (!query.trim() || `${item.title} ${plainText(item.notes)}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())));
  const add = () => { setForm(blank(selectedDate, section)); setError(''); setVisible(true); };
  const save = async () => { if (!form.title.trim()) { setError('Enter a title.'); return; } if (!/^\d{4}-\d{2}-\d{2}$/.test(form.plan_date)) { setError('Choose a valid date.'); return; } setItems(await savePlanItem({ ...form, title: form.title.trim() })); setVisible(false); };
  const toggleStudyDay = async (day: number) => { const next = studyDays.includes(day) ? studyDays.filter((item) => item !== day) : [...studyDays, day].sort(); setStudyDays(next); await setAppSetting('personal_study_days', JSON.stringify(next)); };
  const itemCard = (item: PlanItem) => <View key={item.id} style={styles.itemCard}><Pressable accessibilityRole="checkbox" aria-checked={Boolean(item.completed)} accessibilityLabel={`Mark ${item.title} ${item.completed ? 'incomplete' : 'complete'}`} onPress={async () => setItems(await togglePlanItem(item))} style={[styles.check, item.completed ? styles.checked : undefined]}><MaterialSymbol name={item.completed ? 'check' : 'radio_button_unchecked'} size={19} color={item.completed ? colors.onPrimary : colors.primary} /></Pressable><View style={styles.itemBody}><Text style={[styles.itemTitle, item.completed ? styles.strike : undefined]}>{item.title}</Text><Text style={styles.meta}>{dateLabel(item.plan_date)}{item.plan_time ? ` · ${item.plan_time}` : ''}</Text>{item.notes ? <RichTextPreview value={item.notes} style={styles.note} numberOfLines={2}/> : null}</View><MaterialIconButton label="Delete" icon="delete" onPress={async () => setItems(await removePlanItem(item.id))} /></View>;

  return <SafeAreaView style={styles.safe} edges={['top']}><MaterialActionPage actionLabel="Add plan" onAction={add} contentStyle={styles.content}>
    <View style={styles.header}><View><Text accessibilityRole="header" style={styles.heading}>Personal</Text><Text style={styles.subtitle}>Bible reading and personal study schedule.</Text></View></View>
    <MaterialSegments<PersonalSection> label="Personal plans" value={section} onChange={setSection}
      options={[{ value: 'Bible reading plan', label: 'Bible reading plan' }, { value: 'Personal study', label: 'Personal study' }]} />
    {section === 'Personal study' ? <View style={styles.weeklyCard}><View style={styles.weeklyHeading}><View><Text style={styles.weeklyTitle}>Days per week</Text><Text style={styles.meta}>Choose which days you want to study.</Text></View></View><View style={styles.weekRow}>{week.map((day) => <Pressable key={day.key} accessibilityLabel={day.full} onPress={() => toggleStudyDay(day.key)} style={[styles.weekDay, studyDays.includes(day.key) && styles.weekDayActive]}><Text style={[styles.weekLabel, studyDays.includes(day.key) && styles.weekLabelActive]}>{day.label}</Text></Pressable>)}</View><Text style={styles.daysSummary}>{studyDays.length ? studyDays.map((day) => week[day].full).join(' · ') : 'No days selected'}</Text></View> : null}
    <View style={styles.calendarCard}>
      <MonthCalendar month={visibleMonth} selectedDate={selectedDate} onSelectDate={setSelectedDate}
        onChangeMonth={setVisibleMonth} markedDates={new Set(sectionItems.map((item) => item.plan_date))} showToday />
    </View>
    <View style={styles.dateHeader}><View><Text style={styles.dateTitle}>{dateLabel(selectedDate)}</Text><Text style={styles.meta}>{selectedItems.length ? `${selectedItems.length} item(s)` : section === 'Personal study' && studyDays.includes(new Date(`${selectedDate}T00:00:00`).getDay()) ? 'Personal study day' : 'Nothing scheduled yet'}</Text></View></View>
    <View style={styles.search}><SearchInput value={query} onChangeText={setQuery}
      placeholder={section === 'Bible reading plan' ? 'Search reading plan' : 'Search personal study'} /></View>
    {selectedItems.length ? selectedItems.map(itemCard) : <View style={styles.empty}><Text style={styles.emptyTitle}>{query ? 'No matches' : 'Nothing recorded yet'}</Text><Text style={styles.meta}>{query ? 'Try another search.' : 'Tap Add plan to schedule something for this day.'}</Text></View>}
  </MaterialActionPage>
    <MaterialOverlay visible={visible} onClose={() => setVisible(false)}
      title={section === 'Bible reading plan' ? 'Bible reading' : 'Personal study'}
      actions={<MaterialButton label="Save" onPress={save} />}>
      <Text style={styles.label}>Title</Text>
      <TextInput accessibilityLabel="Title" placeholder={section === 'Bible reading plan' ? 'Example: Genesis 1–3' : 'Topic or chapter'}
        placeholderTextColor={colors.onSurfaceVariant} value={form.title}
        onChangeText={(title) => setForm({ ...form, title })} style={styles.input} />
      <DateTimeFieldRow
        date={<DateField compact label="Date" value={form.plan_date} onChange={(plan_date) => setForm({ ...form, plan_date })} />}
        time={<View>
          <Text style={styles.label}>Time (optional)</Text>
          <TextInput accessibilityLabel="Time (optional)" placeholder="09:00" placeholderTextColor={colors.onSurfaceVariant}
            value={form.plan_time} onChangeText={(plan_time) => setForm({ ...form, plan_time })} style={styles.input} />
        </View>}
      />
      <RichTextEditor value={form.notes} onChange={(notes) => setForm({ ...form, notes })}
        placeholder="Study points or reminders" minHeight={92} />
      {error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
    </MaterialOverlay>
  </SafeAreaView>;
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  safe:{flex:1,backgroundColor:colors.background},
  content: materialStyles.page,
  header: materialStyles.pageHeader,
  heading: { ...materialStyles.headline, color: colors.onSurface },
  subtitle: { ...materialStyles.body, color: colors.onSurfaceVariant, marginTop: 4 },
  weeklyCard:{padding:12,marginBottom:12,borderRadius:17,borderWidth:1,borderColor:colors.outlineVariant,backgroundColor:colors.surface},
  weeklyHeading:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  weeklyTitle:{fontSize:13,fontWeight:'700',color:colors.onSurface},
  weekRow:{flexDirection:'row',justifyContent:'space-between',gap:4,marginTop:12},
  weekDay:{flex:1,minWidth:0,maxWidth:44,aspectRatio:1,borderRadius:13,alignItems:'center',justifyContent:'center',backgroundColor:colors.background},
  weekDayActive:{backgroundColor:colors.primary},
  weekLabel:{fontSize:12,fontWeight:'700',color:colors.onSurfaceVariant},
  weekLabelActive:{color:colors.onPrimary},
  daysSummary:{fontSize:10,color:colors.onSurfaceVariant,marginTop:10},
  calendarCard:{padding:10,borderRadius:18,borderWidth:1,borderColor:colors.outlineVariant,backgroundColor:colors.surface},
  dateHeader:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginTop:20,marginBottom:10},
  dateTitle:{ ...materialType.titleMedium, color:colors.onSurface,textTransform:'capitalize' },
  meta:{ ...materialType.bodySmall, color:colors.onSurfaceVariant,marginTop:3 },
  itemCard:{flexDirection:'row',alignItems:'center',gap:8,padding:10,marginBottom:8,borderRadius:16,borderWidth:1,borderColor:colors.outlineVariant,backgroundColor:colors.surface},
  check:{width:48,height:48,borderRadius:24,alignItems:'center',justifyContent:'center',backgroundColor:colors.secondaryContainer},
  checked:{backgroundColor:colors.primary},
  itemBody:{flex:1},
  itemTitle:{ ...materialType.titleMedium, color:colors.onSurface },
  strike:{textDecorationLine:'line-through',color:colors.onSurfaceVariant},
  note:{fontSize:10,color:colors.onSurfaceVariant,marginTop:4},
  search: { marginBottom: 12 },
  empty:{padding:20,alignItems:'center',gap:7,borderRadius:17,borderWidth:1,borderColor:colors.outlineVariant,backgroundColor:colors.surface},
  emptyTitle:{ ...materialType.titleMedium, color:colors.onSurface },





  label: { ...materialStyles.fieldLabel, color: colors.onSurface },
  input: { ...materialStyles.outlinedField, borderColor: colors.outline, color: colors.onSurface, backgroundColor: colors.surface },
  error:{color:colors.error,fontSize:12,marginTop:8},


});
