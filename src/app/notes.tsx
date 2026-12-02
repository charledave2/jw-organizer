import { AppText as Text, AppTextInput as TextInput } from '../ui/AppText';
import { ComponentProps, useCallback, useEffect, useRef, useState } from 'react';
import { MaterialSymbol } from '../ui/MaterialSymbol';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, ScrollViewInstance, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getAllOrganizerNotes, getOrganizerNotes, NoteCategory, OrganizerNote, removeOrganizerNote, saveOrganizerNote } from '../data/database';
import { materialStyles, ThemeColors, useAppTheme } from '../ui/theme';
import { SearchInput } from '../ui/SearchFilters';
import { DateField } from '../ui/DateTimeFields';
import { plainText, RichTextEditor, RichTextPreview } from '../ui/RichTextEditor';

const categories: { key: NoteCategory; label: string; icon: ComponentProps<typeof MaterialSymbol>['name']; intro: string }[] = [
  { key: 'Midweek', label: 'Midweek', icon: 'calendar_today', intro: 'Notes from the midweek meeting.' },
  { key: 'Weekend', label: 'Weekend', icon: 'group', intro: 'Notes from the weekend meeting.' },
  { key: 'Journal', label: 'Journal', icon: 'menu_book', intro: 'Ministry experiences and reflections.' },
  { key: 'Prompter', label: 'Prompter', icon: 'article', intro: 'Talk and presentation scripts.' },
];
const todayKey = () => { const d = new Date(); return `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}-${`${d.getDate()}`.padStart(2, '0')}`; };
const dateLabel = (key: string) => { if (!key) return 'No date'; const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }); };
const emptyForm = (category: NoteCategory) => ({ category, title: '', content: '', note_date: todayKey() });
type NotesSection = 'Notes' | 'Calendar' | 'My Journal' | 'Prompter';
const weekdayInitials = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const keyForDate = (year: number, month: number, day: number) => `${year}-${`${month + 1}`.padStart(2, '0')}-${`${day}`.padStart(2, '0')}`;

export default function NotesScreen() {
  const { colors } = useAppTheme();
  const styles = createStyles(colors);
  const [category, setCategory] = useState<NoteCategory | 'All'>('Midweek');
  const [section, setSection] = useState<NotesSection>('Notes');
  const [selectedDate, setSelectedDate] = useState(todayKey());
  const [visibleMonth, setVisibleMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [notes, setNotes] = useState<OrganizerNote[]>([]);
  const [query, setQuery] = useState('');
  const [formVisible, setFormVisible] = useState(false);
  const [editing, setEditing] = useState<OrganizerNote | null>(null);
  const [form, setForm] = useState(emptyForm('Midweek'));
  const [error, setError] = useState('');
  const [prompt, setPrompt] = useState<OrganizerNote | null>(null);
  const [playing, setPlaying] = useState(false);
  const [fontSize, setFontSize] = useState(23);
  const [speed, setSpeed] = useState(1);
  const scrollRef = useRef<ScrollViewInstance | null>(null);
  const scrollY = useRef(0);
  const viewportHeight = useRef(0);
  const contentHeight = useRef(0);
  const selected = categories.find((item) => item.key === category) ?? { key: 'All' as const, label: 'All', icon: 'collections_bookmark' as const, intro: 'All meeting notes, journal entries, and prompter scripts.' };
  const refresh = useCallback(async () => setNotes(await getAllOrganizerNotes()), []);
  useEffect(() => { refresh(); }, [refresh]);
  useEffect(() => {
    if (!playing || !prompt) return;
    const interval = setInterval(() => {
      const max = Math.max(0, contentHeight.current - viewportHeight.current);
      const next = Math.min(max, scrollY.current + speed);
      scrollY.current = next;
      scrollRef.current?.scrollTo({ y: next, animated: false });
      if (next >= max) setPlaying(false);
    }, 45);
    return () => clearInterval(interval);
  }, [playing, prompt, speed]);

  const openNew = () => { const formCategory = section === 'My Journal' ? 'Journal' : section === 'Prompter' ? 'Prompter' : category === 'Weekend' ? 'Weekend' : 'Midweek'; setEditing(null); setForm(emptyForm(formCategory)); setError(''); setFormVisible(true); };
  const openEdit = (item: OrganizerNote) => { setEditing(item); setForm({ category: item.category, title: item.title, content: item.content, note_date: item.note_date || todayKey() }); setError(''); setFormVisible(true); };
  const save = async () => {
    if (!form.title.trim()) { setError('Enter a title.'); return; }
    if (form.note_date && !/^\d{4}-\d{2}-\d{2}$/.test(form.note_date)) { setError('Choose a valid date.'); return; }
    await saveOrganizerNote({ ...form, title: form.title.trim() }, editing?.id);
    setFormVisible(false); await refresh();
  };
  const openPrompt = (item: OrganizerNote) => { setPrompt(item); setPlaying(false); setFontSize(23); scrollY.current = 0; };
  const monthYear = visibleMonth.getFullYear();
  const monthIndex = visibleMonth.getMonth();
  const monthCells: (number | null)[] = [...Array((new Date(monthYear, monthIndex, 1).getDay() + 6) % 7).fill(null), ...Array.from({ length: new Date(monthYear, monthIndex + 1, 0).getDate() }, (_, i) => i + 1)];
  while (monthCells.length % 7) monthCells.push(null);
  const sectionNotes = notes.filter((item) => section === 'My Journal' ? item.category === 'Journal' : section === 'Prompter' ? item.category === 'Prompter' : section === 'Calendar' ? item.note_date === selectedDate : (item.category === 'Midweek' || item.category === 'Weekend') && (category === 'All' || item.category === category));
  const filteredNotes = sectionNotes.filter((item) => !query.trim() || `${item.title} ${plainText(item.content)} ${item.category}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));

  return <SafeAreaView style={styles.safe} edges={['top']}>
    <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':'height'}><ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      <View style={styles.header}><View><Text accessibilityRole="header" style={styles.heading}>Notes</Text><Text style={styles.subtitle}>Your notes, journal, and prompter scripts.</Text></View><Pressable accessibilityLabel="Create note" onPress={openNew} style={styles.addButton}><MaterialSymbol name="add" size={22} color={colors.onPrimaryContainer} /></Pressable></View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryRow}>{(['Notes','Calendar','My Journal','Prompter'] as NotesSection[]).map((item) => <Pressable key={item} accessibilityRole="tab" accessibilityState={{ selected: section === item }} onPress={() => setSection(item)} style={[styles.categoryPill, section === item && styles.categoryPillActive]}><Text style={[styles.categoryText, section === item && styles.categoryTextActive]}>{item}</Text></Pressable>)}</ScrollView>
      {section === 'Notes' ? <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryRow}>{([{key:'All',label:'All'},{key:'Midweek',label:'Midweek'},{key:'Weekend',label:'Weekend'}] as {key:NoteCategory|'All';label:string}[]).map((item) => <Pressable key={item.key} accessibilityRole="button" accessibilityState={{ selected: category === item.key }} onPress={() => setCategory(item.key)} style={[styles.categoryPill, category === item.key && styles.categoryPillActive]}><Text style={[styles.categoryText, category === item.key && styles.categoryTextActive]}>{item.label}</Text></Pressable>)}</ScrollView> : null}
      <View style={styles.intro}><View style={styles.introIcon}><MaterialSymbol name={section === 'Calendar' ? 'calendar_today' : section === 'My Journal' ? 'menu_book' : section === 'Prompter' ? 'article' : selected.icon} size={20} color={colors.primary}/></View><View style={{flex:1}}><Text style={styles.introTitle}>{section === 'Calendar' ? 'Notes calendar' : section}</Text><Text style={styles.introText}>{section === 'Calendar' ? 'Choose a date to view your notes.' : section === 'My Journal' ? 'Ministry experiences and reflections.' : section === 'Prompter' ? 'Talk and presentation scripts.' : 'Notes from midweek and weekend meetings.'}</Text></View></View>
      {section === 'Calendar' ? <View style={styles.calendarCard}><View style={styles.calendarHeader}><Pressable onPress={() => setVisibleMonth(new Date(monthYear, monthIndex - 1, 1))}><MaterialSymbol name="chevron_left" size={19} color={colors.onSurface}/></Pressable><Text style={styles.calendarMonth}>{visibleMonth.toLocaleDateString('en-US',{month:'long',year:'numeric'})}</Text><Pressable onPress={() => setVisibleMonth(new Date(monthYear, monthIndex + 1, 1))}><MaterialSymbol name="chevron_right" size={19} color={colors.onSurface}/></Pressable></View><View style={styles.calendarGrid}>{weekdayInitials.map((d,i)=><Text key={`${d}-${i}`} style={styles.calendarWeekday}>{d}</Text>)}{monthCells.map((day,i)=>day ? <Pressable key={i} onPress={() => setSelectedDate(keyForDate(monthYear,monthIndex,day))} style={styles.calendarDay}><View style={[styles.calendarCircle, selectedDate===keyForDate(monthYear,monthIndex,day)&&styles.calendarSelected]}><Text style={[styles.calendarDayText, selectedDate===keyForDate(monthYear,monthIndex,day)&&styles.calendarSelectedText]}>{day}</Text></View><View style={[styles.calendarDot,notes.some(n=>n.note_date===keyForDate(monthYear,monthIndex,day))&&styles.calendarDotActive]}/></Pressable> : <View key={i} style={styles.calendarDay}/>)}</View></View> : null}
      <View style={{ marginBottom: 12 }}><SearchInput value={query} onChangeText={setQuery} placeholder="Search notes" /></View>
      {filteredNotes.length ? filteredNotes.map((item) => <View key={item.id} style={styles.noteCard}>
        <Pressable onPress={() => item.category === 'Prompter' ? openPrompt(item) : openEdit(item)} style={styles.noteMain}><Text style={styles.noteTitle}>{item.title}</Text>{section === 'Notes' && category === 'All' ? <Text style={styles.categoryTag}>{item.category}</Text> : null}<Text style={styles.noteDate}>{dateLabel(item.note_date)}</Text>{item.content ? <RichTextPreview value={item.content} numberOfLines={item.category === 'Prompter' ? 3 : 4} style={styles.noteExcerpt}/> : <Text style={styles.noteExcerpt}>This note is empty.</Text>}{item.category === 'Prompter' ? <Text style={styles.openPrompt}><MaterialSymbol name="play_circle" size={15} color={colors.primary}/>  Open prompter</Text> : null}</Pressable>
        <View style={styles.cardActions}><Pressable accessibilityLabel="Edit" onPress={() => openEdit(item)} style={styles.actionButton}><MaterialSymbol name="edit" size={18} color={colors.onSurfaceVariant}/></Pressable><Pressable accessibilityLabel="Delete" onPress={async () => { await removeOrganizerNote(item.id, item.category); await refresh(); }} style={styles.actionButton}><MaterialSymbol name="delete" size={17} color={colors.onSurfaceVariant}/></Pressable></View>
      </View>) : <View style={styles.empty}><View style={styles.emptyIcon}><MaterialSymbol name={section === 'Calendar' ? 'calendar_today' : section === 'My Journal' ? 'menu_book' : section === 'Prompter' ? 'article' : selected.icon} size={23} color={colors.primary}/></View><Text style={styles.emptyTitle}>{query ? 'No matches' : section === 'Calendar' ? 'No notes for this day' : section === 'My Journal' ? 'No journal entries yet' : section === 'Prompter' ? 'No prompter scripts yet' : 'No meeting notes yet'}</Text><Text style={styles.emptyText}>{query ? 'Try another search or choose a different category.' : 'Tap + to create your first note.'}</Text></View>}
      <Text style={styles.privacy}><MaterialSymbol name="lock" size={12} color={colors.onSurfaceVariant}/>  Saved only on your device</Text>
    </ScrollView></KeyboardAvoidingView>

    <Modal visible={formVisible} animationType="slide" transparent onRequestClose={() => setFormVisible(false)}><KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}><View style={styles.backdrop}><View style={styles.sheet}><View style={styles.handle}/><View style={styles.sheetHeader}><View><Text style={styles.sheetTitle}>{editing ? 'Edit note' : form.category === 'Journal' ? 'New journal entry' : form.category === 'Prompter' ? 'New prompter script' : `New ${form.category.toLowerCase()} notes`}</Text><Text style={styles.sheetSubtitle}>{form.category === 'Prompter' ? 'Save this script to use in the prompter.' : categories.find((item) => item.key === form.category)?.intro}</Text></View><Pressable onPress={() => setFormVisible(false)}><MaterialSymbol name="close" size={23} color={colors.onSurface}/></Pressable></View><ScrollView keyboardShouldPersistTaps="handled">
      <Text style={styles.label}>Title</Text><TextInput placeholder={form.category === 'Prompter' ? 'Script title' : 'Example: Watchtower study'} placeholderTextColor={colors.onSurfaceVariant} value={form.title} onChangeText={(title) => setForm({...form,title})} style={styles.input}/>
      <DateField label="Date" value={form.note_date} onChange={(note_date) => setForm({ ...form, note_date })} />
      <RichTextEditor value={form.content} onChange={(content) => setForm({...form,content})} placeholder={form.category === 'Prompter' ? 'Enter the full script here…' : 'Write here…'} minHeight={210}/>
      {error ? <Text style={styles.error}>{error}</Text> : null}<Pressable onPress={save} style={styles.saveButton}><Text style={styles.saveButtonText}>Save note</Text></Pressable>
    </ScrollView></View></View></KeyboardAvoidingView></Modal>

    <Modal visible={Boolean(prompt)} animationType="fade" onRequestClose={() => {setPlaying(false);setPrompt(null);}}><SafeAreaView style={styles.promptSafe}>
      <View style={styles.promptHeader}><Pressable onPress={() => {setPlaying(false);setPrompt(null);}} style={styles.promptClose}><MaterialSymbol name="close" size={22} color={colors.onSurface}/></Pressable><View style={{flex:1}}><Text numberOfLines={1} style={styles.promptTitle}>{prompt?.title}</Text><Text style={styles.promptSubtitle}>Prompter</Text></View><Pressable onPress={() => prompt && openEdit(prompt)} style={styles.promptClose}><MaterialSymbol name="edit" size={20} color={colors.onSurface}/></Pressable></View>
      <View style={styles.promptControls}><View style={styles.controlGroup}><Pressable accessibilityLabel="Decrease font size" onPress={() => setFontSize((n)=>Math.max(17,n-2))} style={styles.controlButton}><MaterialSymbol name="remove" size={18} color={colors.onSurface}/></Pressable><Text style={styles.controlValue}>{fontSize}</Text><Pressable accessibilityLabel="Increase font size" onPress={() => setFontSize((n)=>Math.min(38,n+2))} style={styles.controlButton}><MaterialSymbol name="add" size={18} color={colors.onSurface}/></Pressable></View><View style={styles.controlGroup}><Pressable accessibilityLabel="Decrease scroll speed" onPress={() => setSpeed((n)=>Math.max(1,n-1))} style={styles.controlButton}><MaterialSymbol name="remove" size={18} color={colors.onSurface}/></Pressable><Text style={styles.controlValue}>{speed === 1 ? 'Slow' : speed === 2 ? 'Medium' : 'Fast'}</Text><Pressable accessibilityLabel="Increase scroll speed" onPress={() => setSpeed((n)=>Math.min(3,n+1))} style={styles.controlButton}><MaterialSymbol name="add" size={18} color={colors.onSurface}/></Pressable></View></View>
      <ScrollView ref={scrollRef} style={styles.promptScroll} contentContainerStyle={styles.promptBody} onLayout={(e)=>{viewportHeight.current=e.nativeEvent.layout.height;}} onContentSizeChange={(_,h)=>{contentHeight.current=h;}} onScroll={(e)=>{scrollY.current=e.nativeEvent.contentOffset.y;}} scrollEventThrottle={100}><RichTextPreview value={prompt?.content ?? ''} style={[styles.scriptText,{fontSize,lineHeight:fontSize*1.55}]}/></ScrollView>
      <View style={styles.promptFooter}><Pressable onPress={() => {scrollY.current=0;scrollRef.current?.scrollTo({y:0,animated:true});setPlaying(false);}} style={styles.resetButton}><MaterialSymbol name="refresh" size={19} color={colors.primary}/><Text style={styles.resetText}>Start over</Text></Pressable><Pressable onPress={() => setPlaying((v)=>!v)} style={styles.playButton}><MaterialSymbol name={playing?'pause':'play_arrow'} size={19} color={colors.onPrimary}/><Text style={styles.playText}>{playing?'Pause':'Auto-scroll'}</Text></Pressable></View>
    </SafeAreaView></Modal>
  </SafeAreaView>;
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  safe:{flex:1,backgroundColor:colors.background},
  content: materialStyles.page,
  header:{minHeight:65,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  heading: { ...materialStyles.headline, color: colors.onSurface },
  subtitle: { ...materialStyles.body, color: colors.onSurfaceVariant, marginTop: 4 },
  addButton: { ...materialStyles.floatingButton, backgroundColor: colors.primaryContainer },
  categoryRow:{gap:8,paddingVertical:12},
  categoryPill:{paddingHorizontal:13,paddingVertical:9,borderRadius: 8,backgroundColor:colors.surface,borderWidth:1,borderColor:colors.outlineVariant,flexDirection:'row',alignItems:'center',gap:6},
  categoryPillActive:{backgroundColor:colors.secondaryContainer,borderColor:colors.secondaryContainer},
  categoryText:{fontSize:12,color:colors.onSurfaceVariant,fontWeight:'600'},
  categoryTextActive:{color:colors.onSecondaryContainer},
  intro:{flexDirection:'row',alignItems:'center',gap:11,padding:14,marginBottom:14,borderRadius:17,borderWidth:1,borderColor:colors.outlineVariant,backgroundColor:colors.surface},
  introIcon:{width:38,height:38,borderRadius:13,backgroundColor:colors.secondaryContainer,alignItems:'center',justifyContent:'center'},
  introTitle:{fontSize:14,fontWeight:'700',color:colors.onSurface},
  introText:{fontSize:11,color:colors.onSurfaceVariant,marginTop:3},
  calendarCard:{padding:12,marginBottom:14,borderRadius:17,borderWidth:1,borderColor:colors.outlineVariant,backgroundColor:colors.surface},
  calendarHeader:{height:37,flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:6},
  calendarMonth:{fontSize:13,fontWeight:'700',color:colors.onSurface,textTransform:'capitalize'},
  calendarGrid:{flexDirection:'row',flexWrap:'wrap'},
  calendarWeekday:{width:`${100/7}%`,height:26,textAlign:'center',fontSize:10,fontWeight:'700',color:colors.onSurfaceVariant},
  calendarDay:{width:`${100/7}%`,height:37,alignItems:'center',justifyContent:'center'},
  calendarCircle:{width:28,height:28,borderRadius:14,alignItems:'center',justifyContent:'center'},
  calendarSelected:{backgroundColor:colors.primary},
  calendarDayText:{fontSize:11,color:colors.onSurface},
  calendarSelectedText:{color:colors.onPrimary,fontWeight:'700'},
  calendarDot:{width:4,height:4,borderRadius:2},
  calendarDotActive:{backgroundColor:colors.tertiary},
  noteCard:{flexDirection:'row',gap:8,padding:14,marginBottom:9,borderRadius:17,borderWidth:1,borderColor:colors.outlineVariant,backgroundColor:colors.surface},
  noteMain:{flex:1},
  noteTitle:{fontSize:14,fontWeight:'700',color:colors.onSurface},
  categoryTag:{fontSize:10,fontWeight:'700',color:colors.primary,marginTop:4},
  noteDate:{fontSize:10,color:colors.primary,marginTop:5,fontWeight:'600'},
  noteExcerpt:{fontSize:12,color:colors.onSurfaceVariant,lineHeight:18,marginTop:8},
  openPrompt:{fontSize:11,fontWeight:'700',color:colors.primary,marginTop:10},
  cardActions:{gap:5},
  actionButton:{padding:5},
  empty:{marginTop:5,padding:28,alignItems:'center',gap:8,borderRadius:18,borderWidth:1,borderColor:colors.outlineVariant,backgroundColor:colors.surface},
  emptyIcon:{width:44,height:44,borderRadius:16,backgroundColor:colors.secondaryContainer,alignItems:'center',justifyContent:'center'},
  emptyTitle:{fontSize:14,fontWeight:'700',color:colors.onSurface},
  emptyText:{fontSize:11,color:colors.onSurfaceVariant},
  privacy:{fontSize:11,color:colors.onSurfaceVariant,alignSelf:'center',marginTop:20},
  backdrop:{flex:1,justifyContent:'flex-end',backgroundColor: colors.scrim},
  sheet: { ...materialStyles.sheet, maxHeight:'90%',paddingHorizontal:22,paddingTop:10,paddingBottom:28,backgroundColor: colors.surfaceContainerLow },
  handle:{width:36,height:4,borderRadius:2,backgroundColor:colors.outlineVariant,alignSelf:'center',marginBottom:18},
  sheetHeader:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:14,marginBottom:8},
  sheetTitle:{fontSize:19,fontWeight:'700',color:colors.onSurface},
  sheetSubtitle:{fontSize:11,color:colors.onSurfaceVariant,marginTop:4},
  label:{fontSize:12,fontWeight:'600',color:colors.onSurface,marginTop:12,marginBottom:6},
  input: { ...materialStyles.outlinedField, borderColor: colors.outline, color: colors.onSurface, backgroundColor: colors.surface },
  contentInput:{height:210,padding:12},
  error:{fontSize:12,color:colors.error,marginTop:8},
  saveButton: { ...materialStyles.filledButton, backgroundColor: colors.primary, marginTop: 18 },
  saveButtonText:{fontSize:14,fontWeight:'700',color:colors.onPrimary},
  promptSafe:{flex:1,backgroundColor:colors.background},
  promptHeader:{flexDirection:'row',alignItems:'center',gap:11,paddingHorizontal:16,paddingVertical:10,borderBottomWidth:1,borderBottomColor:colors.outlineVariant,backgroundColor:colors.surface},
  promptClose:{width:36,height:36,borderRadius:13,alignItems:'center',justifyContent:'center',backgroundColor:colors.background},
  promptTitle:{fontSize:14,fontWeight:'700',color:colors.onSurface},
  promptSubtitle:{fontSize:10,color:colors.onSurfaceVariant,marginTop:2},
  promptControls:{minHeight:53,flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:17,borderBottomWidth:1,borderBottomColor:colors.outlineVariant,backgroundColor:colors.surface},
  controlGroup:{flexDirection:'row',alignItems:'center',gap:9},
  controlButton:{width:30,height:30,borderRadius:11,alignItems:'center',justifyContent:'center',backgroundColor:colors.background},
  controlValue:{fontSize:11,fontWeight:'600',color:colors.onSurface},
  promptScroll:{flex:1},
  promptBody:{paddingHorizontal:25,paddingVertical:28},
  scriptText:{color:colors.onSurface,fontWeight:'500'},
  promptFooter:{flexDirection:'row',gap:10,padding:14,paddingBottom:18,borderTopWidth:1,borderTopColor:colors.outlineVariant,backgroundColor:colors.surface},
  resetButton:{flex:1,height:46,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:7,borderRadius:14,backgroundColor:colors.secondaryContainer},
  resetText:{fontSize:13,fontWeight:'700',color:colors.onSecondaryContainer},
  playButton:{flex:1,height:46,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:7,borderRadius:14,backgroundColor:colors.primary},
  playText:{fontSize:13,fontWeight:'700',color:colors.onPrimary},
});
