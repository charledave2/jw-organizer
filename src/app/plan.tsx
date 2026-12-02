import { AppText as Text, AppTextInput as TextInput } from '../ui/AppText';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { MaterialSymbol } from '../ui/MaterialSymbol';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getAppSetting, getPlanItems, PlanItem, removePlanItem, savePlanItem, setAppSetting, togglePlanItem } from '../data/database';
import { materialStyles, ThemeColors, useAppTheme } from '../ui/theme';
import { SearchInput } from '../ui/SearchFilters';
import { DateField } from '../ui/DateTimeFields';
import { plainText, RichTextEditor, RichTextPreview } from '../ui/RichTextEditor';

type PersonalSection = 'Bible reading plan' | 'Personal study';
const week = [{ key: 0, label: 'S', full: 'Sunday' }, { key: 1, label: 'M', full: 'Monday' }, { key: 2, label: 'T', full: 'Tuesday' }, { key: 3, label: 'W', full: 'Wednesday' }, { key: 4, label: 'T', full: 'Thursday' }, { key: 5, label: 'F', full: 'Friday' }, { key: 6, label: 'S', full: 'Saturday' }];
const todayKey = () => { const d = new Date(); return `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}-${`${d.getDate()}`.padStart(2, '0')}`; };
const dateKey = (year: number, month: number, day: number) => `${year}-${`${month + 1}`.padStart(2, '0')}-${`${day}`.padStart(2, '0')}`;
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
  const year = visibleMonth.getFullYear(); const month = visibleMonth.getMonth();
  const cells: (number | null)[] = [...Array((new Date(year, month, 1).getDay() + 6) % 7).fill(null), ...Array.from({ length: new Date(year, month + 1, 0).getDate() }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  const sectionItems = useMemo(() => items.filter((item) => item.category === (section === 'Bible reading plan' ? 'Bible reading' : 'Personal study')), [items, section]);
  const monthItems = sectionItems.filter((item) => item.plan_date.startsWith(`${year}-${`${month + 1}`.padStart(2, '0')}`));
  const selectedItems = sectionItems.filter((item) => item.plan_date === selectedDate && (!query.trim() || `${item.title} ${plainText(item.notes)}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())));
  const add = () => { setForm(blank(selectedDate, section)); setError(''); setVisible(true); };
  const save = async () => { if (!form.title.trim()) { setError('Enter a title.'); return; } if (!/^\d{4}-\d{2}-\d{2}$/.test(form.plan_date)) { setError('Choose a valid date.'); return; } setItems(await savePlanItem({ ...form, title: form.title.trim() })); setVisible(false); };
  const toggleStudyDay = async (day: number) => { const next = studyDays.includes(day) ? studyDays.filter((item) => item !== day) : [...studyDays, day].sort(); setStudyDays(next); await setAppSetting('personal_study_days', JSON.stringify(next)); };
  const itemCard = (item: PlanItem) => <View key={item.id} style={styles.itemCard}><Pressable onPress={async () => setItems(await togglePlanItem(item))} style={[styles.check, item.completed ? styles.checked : undefined]}><MaterialSymbol name={item.completed ? 'check' : 'radio_button_unchecked'} size={19} color={item.completed ? colors.onPrimary : colors.primary} /></Pressable><View style={styles.itemBody}><Text style={[styles.itemTitle, item.completed ? styles.strike : undefined]}>{item.title}</Text><Text style={styles.meta}>{dateLabel(item.plan_date)}{item.plan_time ? ` · ${item.plan_time}` : ''}</Text>{item.notes ? <RichTextPreview value={item.notes} style={styles.note} numberOfLines={2}/> : null}</View><Pressable accessibilityLabel="Delete" onPress={async () => setItems(await removePlanItem(item.id))} style={styles.delete}><MaterialSymbol name="delete" size={17} color={colors.onSurfaceVariant} /></Pressable></View>;

  return <SafeAreaView style={styles.safe} edges={['top']}><KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':'height'}><ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
    <View style={styles.header}><View><Text accessibilityRole="header" style={styles.heading}>Personal</Text><Text style={styles.subtitle}>Bible reading and personal study schedule.</Text></View><Pressable accessibilityLabel="Add" onPress={add} style={styles.addButton}><MaterialSymbol name="add" size={22} color={colors.onPrimaryContainer} /></Pressable></View>
    <View style={styles.tabs}>{(['Bible reading plan', 'Personal study'] as const).map((value) => <Pressable key={value} accessibilityRole="tab" accessibilityState={{ selected: section === value }} onPress={() => setSection(value)} style={[styles.tab, section === value && styles.tabActive]}><Text style={[styles.tabText, section === value && styles.tabTextActive]}>{value}</Text></Pressable>)}</View>
    {section === 'Personal study' ? <View style={styles.weeklyCard}><View style={styles.weeklyHeading}><View><Text style={styles.weeklyTitle}>Days per week</Text><Text style={styles.meta}>Choose which days you want to study.</Text></View><MaterialSymbol name="repeat" size={18} color={colors.primary} /></View><View style={styles.weekRow}>{week.map((day) => <Pressable key={day.key} accessibilityLabel={day.full} onPress={() => toggleStudyDay(day.key)} style={[styles.weekDay, studyDays.includes(day.key) && styles.weekDayActive]}><Text style={[styles.weekLabel, studyDays.includes(day.key) && styles.weekLabelActive]}>{day.label}</Text></Pressable>)}</View><Text style={styles.daysSummary}>{studyDays.length ? studyDays.map((day) => week[day].full).join(' · ') : 'No days selected'}</Text></View> : null}
    <View style={styles.calendarCard}><View style={styles.calendarHeader}><Pressable accessibilityLabel="Previous month" onPress={() => setVisibleMonth(new Date(year, month - 1, 1))}><MaterialSymbol name="chevron_left" size={19} color={colors.onSurface} /></Pressable><Text style={styles.month}>{visibleMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</Text><Pressable accessibilityLabel="Next month" onPress={() => setVisibleMonth(new Date(year, month + 1, 1))}><MaterialSymbol name="chevron_right" size={19} color={colors.onSurface} /></Pressable></View><View style={styles.daysGrid}>{['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, index) => <Text key={`${day}${index}`} style={styles.weekday}>{day}</Text>)}{cells.map((day, index) => { if (!day) return <View key={`blank${index}`} style={styles.dayCell} />; const key = dateKey(year, month, day); const active = selectedDate === key; const hasPlan = monthItems.some((item) => item.plan_date === key); return <Pressable key={key} onPress={() => setSelectedDate(key)} style={styles.dayCell}><View style={[styles.dayCircle, active && styles.daySelected, key === todayKey() && !active && styles.dayToday]}><Text style={[styles.dayText, active && styles.daySelectedText]}>{day}</Text></View><View style={[styles.dot, hasPlan && styles.dotActive]} /></Pressable>; })}</View></View>
    <View style={styles.dateHeader}><View><Text style={styles.dateTitle}>{dateLabel(selectedDate)}</Text><Text style={styles.meta}>{selectedItems.length ? `${selectedItems.length} item(s)` : section === 'Personal study' && studyDays.includes(new Date(`${selectedDate}T00:00:00`).getDay()) ? 'Personal study day' : 'Nothing scheduled yet'}</Text></View><Pressable onPress={add} style={styles.addSmall}><MaterialSymbol name="add" size={18} color={colors.primary} /><Text style={styles.addSmallText}>Add</Text></Pressable></View>
    <SearchInput value={query} onChangeText={setQuery} placeholder={section === 'Bible reading plan' ? 'Search reading plan' : 'Search personal study'} />
    {selectedItems.length ? selectedItems.map(itemCard) : <View style={styles.empty}><MaterialSymbol name={section === 'Bible reading plan' ? 'menu_book' : 'auto_awesome'} size={25} color={colors.primary} /><Text style={styles.emptyTitle}>{query ? 'No matches' : 'Nothing recorded yet'}</Text><Text style={styles.meta}>{query ? 'Try another search.' : 'Tap Add to plan something for this day.'}</Text></View>}
    <Text style={styles.privacy}><MaterialSymbol name="lock" size={12} color={colors.onSurfaceVariant} />  Saved only on your device</Text>
  </ScrollView></KeyboardAvoidingView>
  <Modal visible={visible} animationType="slide" transparent onRequestClose={() => setVisible(false)}><KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}><View style={styles.backdrop}><View style={styles.sheet}><View style={styles.handle} /><View style={styles.sheetHeader}><Text style={styles.sheetTitle}>{section === 'Bible reading plan' ? 'Bible reading' : 'Personal study'}</Text><Pressable onPress={() => setVisible(false)}><MaterialSymbol name="close" size={23} color={colors.onSurface} /></Pressable></View><ScrollView keyboardShouldPersistTaps="handled"><Text style={styles.label}>Title</Text><TextInput placeholder={section === 'Bible reading plan' ? 'Example: Genesis 1–3' : 'Topic or chapter'} placeholderTextColor={colors.onSurfaceVariant} value={form.title} onChangeText={(title) => setForm({ ...form, title })} style={styles.input} /><View style={styles.split}><DateField label="Date" value={form.plan_date} onChange={(plan_date) => setForm({ ...form, plan_date })} /><View style={{ flex: 1 }}><Text style={styles.label}>Time (optional)</Text><TextInput placeholder="09:00" value={form.plan_time} onChangeText={(plan_time) => setForm({ ...form, plan_time })} style={styles.input} /></View></View><RichTextEditor value={form.notes} onChange={(notes) => setForm({ ...form, notes })} placeholder="Study points or reminders" minHeight={100}/>{error ? <Text style={styles.error}>{error}</Text> : null}<Pressable onPress={save} style={styles.save}><Text style={styles.saveText}>Save</Text></Pressable></ScrollView></View></View></KeyboardAvoidingView></Modal>
  </SafeAreaView>;
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  safe:{flex:1,backgroundColor:colors.background},
  content: materialStyles.page,
  header:{minHeight:65,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  heading: { ...materialStyles.headline, color: colors.onSurface },
  subtitle: { ...materialStyles.body, color: colors.onSurfaceVariant, marginTop: 4 },
  addButton: { ...materialStyles.floatingButton, backgroundColor: colors.primaryContainer },
  tabs:{flexDirection:'row',backgroundColor:colors.surfaceContainer,borderRadius:15,padding:4,marginTop:14,marginBottom:14},
  tab:{flex:1,alignItems:'center',justifyContent:'center',paddingVertical:10,borderRadius:12},
  tabActive: { backgroundColor: colors.secondaryContainer },
  tabText:{fontSize:11,color:colors.onSurfaceVariant,fontWeight:'600'},
  tabTextActive: { color: colors.onSecondaryContainer },
  weeklyCard:{padding:14,marginBottom:12,borderRadius:17,borderWidth:1,borderColor:colors.outlineVariant,backgroundColor:colors.surface},
  weeklyHeading:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  weeklyTitle:{fontSize:13,fontWeight:'700',color:colors.onSurface},
  weekRow:{flexDirection:'row',justifyContent:'space-between',marginTop:12},
  weekDay:{width:37,height:37,borderRadius:13,alignItems:'center',justifyContent:'center',backgroundColor:colors.background},
  weekDayActive:{backgroundColor:colors.primary},
  weekLabel:{fontSize:12,fontWeight:'700',color:colors.onSurfaceVariant},
  weekLabelActive:{color:colors.onPrimary},
  daysSummary:{fontSize:10,color:colors.onSurfaceVariant,marginTop:10},
  calendarCard:{padding:12,borderRadius:18,borderWidth:1,borderColor:colors.outlineVariant,backgroundColor:colors.surface},
  calendarHeader:{height:38,flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:5},
  month:{fontSize:14,fontWeight:'700',color:colors.onSurface,textTransform:'capitalize'},
  daysGrid:{flexDirection:'row',flexWrap:'wrap'},
  weekday:{width:`${100/7}%`,height:25,textAlign:'center',fontSize:10,fontWeight:'700',color:colors.onSurfaceVariant},
  dayCell:{width:`${100/7}%`,height:39,alignItems:'center',justifyContent:'center'},
  dayCircle:{width:28,height:28,borderRadius:14,alignItems:'center',justifyContent:'center'},
  daySelected:{backgroundColor:colors.primary},
  dayToday:{borderWidth:1,borderColor:colors.primary},
  dayText:{fontSize:11,color:colors.onSurface},
  daySelectedText:{color:colors.onPrimary,fontWeight:'700'},
  dot:{width:4,height:4,borderRadius:2},
  dotActive:{backgroundColor:colors.tertiary},
  dateHeader:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginTop:20,marginBottom:10},
  dateTitle:{fontSize:15,fontWeight:'700',color:colors.onSurface,textTransform:'capitalize'},
  meta:{fontSize:10,color:colors.onSurfaceVariant,marginTop:3},
  addSmall:{height:34,flexDirection:'row',alignItems:'center',gap:4,paddingHorizontal:10,borderRadius:12,backgroundColor:colors.secondaryContainer},
  addSmallText:{fontSize:11,fontWeight:'700',color:colors.onSecondaryContainer},
  itemCard:{flexDirection:'row',alignItems:'center',gap:10,padding:12,marginBottom:8,borderRadius:16,borderWidth:1,borderColor:colors.outlineVariant,backgroundColor:colors.surface},
  check:{width:32,height:32,borderRadius:12,alignItems:'center',justifyContent:'center',backgroundColor:colors.secondaryContainer},
  checked:{backgroundColor:colors.primary},
  itemBody:{flex:1},
  itemTitle:{fontSize:13,fontWeight:'700',color:colors.onSurface},
  strike:{textDecorationLine:'line-through',color:colors.onSurfaceVariant},
  note:{fontSize:10,color:colors.onSurfaceVariant,marginTop:4},
  delete:{padding:5},
  empty:{padding:24,marginTop:2,alignItems:'center',gap:7,borderRadius:17,borderWidth:1,borderColor:colors.outlineVariant,backgroundColor:colors.surface},
  emptyTitle:{fontSize:13,fontWeight:'700',color:colors.onSurface},
  privacy:{fontSize:10,color:colors.onSurfaceVariant,alignSelf:'center',marginTop:19},
  backdrop:{flex:1,justifyContent:'flex-end',backgroundColor: colors.scrim},
  sheet: { ...materialStyles.sheet, paddingHorizontal:22,paddingTop:10,paddingBottom:28,backgroundColor: colors.surfaceContainerLow },
  handle:{width:36,height:4,borderRadius:2,backgroundColor:colors.outlineVariant,alignSelf:'center',marginBottom:18},
  sheetHeader:{flexDirection:'row',justifyContent:'space-between',alignItems:'center'},
  sheetTitle:{fontSize:19,fontWeight:'700',color:colors.onSurface},
  label:{fontSize:12,fontWeight:'600',color:colors.onSurface,marginTop:11,marginBottom:6},
  input: { ...materialStyles.outlinedField, borderColor: colors.outline, color: colors.onSurface, backgroundColor: colors.surface },
  split:{flexDirection:'row',gap:9},
  multiline:{height:68,textAlignVertical:'top',paddingTop:10},
  error:{color:colors.error,fontSize:12,marginTop:8},
  save: { ...materialStyles.filledButton, backgroundColor: colors.primary, marginTop: 18 },
  saveText:{color:colors.onPrimary,fontWeight:'700',fontSize:14},
});
