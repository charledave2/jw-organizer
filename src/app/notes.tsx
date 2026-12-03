import { MonthCalendar } from '../ui/MonthCalendar';
import { AppText as Text, AppTextInput as TextInput } from '../ui/AppText';
import { useCallback, useEffect, useRef, useState } from 'react';
import { MaterialIconButton, MaterialOverlay } from '../ui/MaterialOverlay';
import { MaterialActionPage } from '../ui/MaterialActionPage';
import { MaterialButton } from '../ui/MaterialButton';
import { MaterialSegments } from '../ui/MaterialSelection';
import { MaterialSymbol } from '../ui/MaterialSymbol';
import { Pressable, ScrollView, ScrollViewInstance, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getAllOrganizerNotes, getOrganizerNotes, NoteCategory, OrganizerNote, removeOrganizerNote, saveOrganizerNote } from '../data/database';
import { materialType, materialStyles, ThemeColors, useAppTheme } from '../ui/theme';
import { FilterRow, SearchInput } from '../ui/SearchFilters';
import { DateField } from '../ui/DateTimeFields';
import { plainText, RichTextEditor, RichTextPreview } from '../ui/RichTextEditor';

const editorDescriptions: Record<NoteCategory, string> = {
  Midweek: 'Notes from the midweek meeting.',
  Weekend: 'Notes from the weekend meeting.',
  Journal: 'Ministry experiences and reflections.',
  Prompter: 'Save this script to use in the prompter.',
};
const todayKey = () => { const d = new Date(); return `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}-${`${d.getDate()}`.padStart(2, '0')}`; };
const dateLabel = (key: string) => { if (!key) return 'No date'; const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }); };
const emptyForm = (category: NoteCategory) => ({ category, title: '', content: '', note_date: todayKey() });
type NotesSection = 'Notes' | 'Calendar' | 'My Journal' | 'Prompter';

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

  const actionLabel = section === 'My Journal' ? 'New entry' : section === 'Prompter' ? 'New script' : 'New note';
  const openNew = () => {
    const formCategory = section === 'My Journal' ? 'Journal' : section === 'Prompter' ? 'Prompter' :
      category === 'Weekend' ? 'Weekend' : 'Midweek';
    const noteDate = section === 'Calendar' ? selectedDate : todayKey();
    setEditing(null);
    setForm({ ...emptyForm(formCategory), note_date: noteDate });
    setError('');
    setFormVisible(true);
  };
  const openEdit = (item: OrganizerNote) => { setEditing(item); setForm({ category: item.category, title: item.title, content: item.content, note_date: item.note_date || todayKey() }); setError(''); setFormVisible(true); };
  const save = async () => {
    if (!form.title.trim()) { setError('Enter a title.'); return; }
    if (form.note_date && !/^\d{4}-\d{2}-\d{2}$/.test(form.note_date)) { setError('Choose a valid date.'); return; }
    const saved = await saveOrganizerNote({ ...form, title: form.title.trim() }, editing?.id);
    if (prompt && prompt.id === editing?.id) {
      setPrompt(saved.find((note) => note.id === prompt.id) ?? null);
      scrollY.current = 0;
    }
    setFormVisible(false);
    await refresh();
  };
  const openPrompt = (item: OrganizerNote) => { setPrompt(item); setPlaying(false); setFontSize(23); scrollY.current = 0; };
  const sectionNotes = notes.filter((item) => section === 'My Journal' ? item.category === 'Journal' : section === 'Prompter' ? item.category === 'Prompter' : section === 'Calendar' ? item.note_date === selectedDate : (item.category === 'Midweek' || item.category === 'Weekend') && (category === 'All' || item.category === category));
  const filteredNotes = sectionNotes.filter((item) => !query.trim() || `${item.title} ${plainText(item.content)} ${item.category}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));

  return <SafeAreaView style={styles.safe} edges={['top']}>
    <MaterialActionPage actionLabel={actionLabel} onAction={openNew} contentStyle={styles.content}>
      <View style={styles.header}><View><Text accessibilityRole="header" style={styles.heading}>Notes</Text><Text style={styles.subtitle}>Your notes, journal, and prompter scripts.</Text></View></View>
      <MaterialSegments<NotesSection> variant="tabs" label="Notes sections" value={section} onChange={setSection}
        options={(['Notes', 'Calendar', 'My Journal', 'Prompter'] as const).map((value) => ({ value, label: value }))} />
      {section === 'Notes' && <FilterRow<NoteCategory | 'All'> value={category} onChange={setCategory}
        options={(['All', 'Midweek', 'Weekend'] as const).map((value) => ({ value, label: value }))} />}
      {section === 'Calendar' && <View style={styles.calendarCard}>
        <Text style={styles.calendarHint}>Choose a date to view your notes.</Text>
        <MonthCalendar month={visibleMonth} selectedDate={selectedDate} onSelectDate={setSelectedDate}
          onChangeMonth={setVisibleMonth} markedDates={new Set(notes.map((note) => note.note_date))} />
      </View>}
      <View style={{ marginBottom: 12 }}><SearchInput value={query} onChangeText={setQuery} placeholder="Search notes" /></View>
      {filteredNotes.length ? filteredNotes.map((item) => <View key={item.id} style={styles.noteCard}>
        <Pressable onPress={() => item.category === 'Prompter' ? openPrompt(item) : openEdit(item)} style={styles.noteMain}><Text style={styles.noteTitle}>{item.title}</Text>{section === 'Notes' && category === 'All' ? <Text style={styles.categoryTag}>{item.category}</Text> : null}<Text style={styles.noteDate}>{dateLabel(item.note_date)}</Text>{item.content ? <RichTextPreview value={item.content} numberOfLines={item.category === 'Prompter' ? 3 : 4} style={styles.noteExcerpt}/> : <Text style={styles.noteExcerpt}>This note is empty.</Text>}{item.category === 'Prompter' ? <Text style={styles.openPrompt}><MaterialSymbol name="play_circle" size={15} color={colors.primary}/>  Open prompter</Text> : null}</Pressable>
        <View style={styles.cardActions}><MaterialIconButton label="Edit" icon="edit" onPress={() => openEdit(item)} /><MaterialIconButton label="Delete" icon="delete" onPress={async () => { await removeOrganizerNote(item.id, item.category); await refresh(); }} /></View>
      </View>) : <View style={styles.empty}><Text style={styles.emptyTitle}>{query ? 'No matches' : section === 'Calendar' ? 'No notes for this day' : section === 'My Journal' ? 'No journal entries yet' : section === 'Prompter' ? 'No prompter scripts yet' : 'No meeting notes yet'}</Text><Text style={styles.emptyText}>{query ? 'Try another search or choose a different category.' : 'Tap ' + actionLabel + ' to get started.'}</Text></View>}
    </MaterialActionPage>

    <MaterialOverlay
      visible={formVisible}
      onClose={() => setFormVisible(false)}
      title={editing ? 'Edit note' : form.category === 'Journal' ? 'New journal entry' : form.category === 'Prompter' ? 'New prompter script' : `New ${form.category.toLowerCase()} notes`}
      subtitle={editorDescriptions[form.category]}
      actions={<MaterialButton label="Save note" onPress={save} />}>
      <Text style={styles.label}>Title</Text>
      <TextInput accessibilityLabel="Title" placeholder={form.category === 'Prompter' ? 'Script title' : 'Example: Watchtower study'} placeholderTextColor={colors.onSurfaceVariant} value={form.title} onChangeText={(title) => setForm({...form,title})} style={styles.input}/>
      <DateField label="Date" value={form.note_date} onChange={(note_date) => setForm({ ...form, note_date })} />
      <RichTextEditor value={form.content} onChange={(content) => setForm({...form,content})} placeholder={form.category === 'Prompter' ? 'Enter the full script here…' : 'Write here…'} minHeight={196}/>
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
    </MaterialOverlay>

    <MaterialOverlay visible={Boolean(prompt) && !formVisible} variant="fullscreen"
      title={prompt?.title ?? 'Prompter'} subtitle="Prompter" closeLabel="Close prompter"
      onClose={() => { setPlaying(false); setPrompt(null); }}
      headerAction={<MaterialIconButton label="Edit script" icon="edit" onPress={() => {
        if (!prompt) return;
        setPlaying(false);
        openEdit(prompt);
      }} />}>
      <View style={styles.promptControls}><View style={styles.controlGroup}><MaterialIconButton label="Decrease font size" icon="remove" onPress={() => setFontSize((n)=>Math.max(17,n-2))} /><Text style={styles.controlValue}>{fontSize}</Text><MaterialIconButton label="Increase font size" icon="add" onPress={() => setFontSize((n)=>Math.min(38,n+2))} /></View><View style={styles.controlGroup}><MaterialIconButton label="Decrease scroll speed" icon="remove" onPress={() => setSpeed((n)=>Math.max(1,n-1))} /><Text style={styles.controlValue}>{speed === 1 ? 'Slow' : speed === 2 ? 'Medium' : 'Fast'}</Text><MaterialIconButton label="Increase scroll speed" icon="add" onPress={() => setSpeed((n)=>Math.min(3,n+1))} /></View></View>
      <ScrollView ref={scrollRef} style={styles.promptScroll} contentContainerStyle={styles.promptBody} onLayout={(e)=>{viewportHeight.current=e.nativeEvent.layout.height;}} onContentSizeChange={(_,h)=>{contentHeight.current=h;}} onScroll={(e)=>{scrollY.current=e.nativeEvent.contentOffset.y;}} scrollEventThrottle={100}><RichTextPreview value={prompt?.content ?? ''} style={[styles.scriptText,{fontSize,lineHeight:fontSize*1.55}]}/></ScrollView>
      <View style={styles.promptFooter}>
        <MaterialButton label="Start over" variant="tonal" icon="refresh" onPress={() => {
          scrollY.current = 0;
          scrollRef.current?.scrollTo({ y: 0, animated: true });
          setPlaying(false);
        }} />
        <MaterialButton label={playing ? 'Pause' : 'Auto-scroll'} icon={playing ? 'pause' : 'play_arrow'}
          onPress={() => setPlaying((value) => !value)} />
      </View>
    </MaterialOverlay>
  </SafeAreaView>;
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  safe:{flex:1,backgroundColor:colors.background},
  content: materialStyles.page,
  header: materialStyles.pageHeader,
  heading: { ...materialStyles.headline, color: colors.onSurface },
  subtitle: { ...materialStyles.body, color: colors.onSurfaceVariant, marginTop: 4 },
  calendarCard:{padding:10,marginBottom:12,borderRadius:17,borderWidth:1,borderColor:colors.outlineVariant,backgroundColor:colors.surface},
  calendarHint: { ...materialType.bodySmall, paddingHorizontal: 4, paddingTop: 2, color: colors.onSurfaceVariant },
  noteCard:{flexDirection:'row',gap:8,padding:12,marginBottom:9,borderRadius:17,borderWidth:1,borderColor:colors.outlineVariant,backgroundColor:colors.surface},
  noteMain:{flex:1},
  noteTitle:{ ...materialType.titleMedium, color:colors.onSurface },
  categoryTag:{fontSize:10,fontWeight:'700',color:colors.primary,marginTop:4},
  noteDate:{ ...materialType.bodySmall, color:colors.primary,marginTop:5 },
  noteExcerpt:{fontSize:12,color:colors.onSurfaceVariant,lineHeight:18,marginTop:8},
  openPrompt:{fontSize:11,fontWeight:'700',color:colors.primary,marginTop:10},
  cardActions:{gap:2},
  empty:{marginTop:5,padding:22,alignItems:'center',gap:6,borderRadius:18,borderWidth:1,borderColor:colors.outlineVariant,backgroundColor:colors.surface},
  emptyTitle:{ ...materialType.titleMedium, color:colors.onSurface },
  emptyText:{ ...materialType.bodyMedium, textAlign:'center', color:colors.onSurfaceVariant },






  label: { ...materialStyles.fieldLabel, color: colors.onSurface },
  input: { ...materialStyles.outlinedField, borderColor: colors.outline, color: colors.onSurface, backgroundColor: colors.surface },
  contentInput:{height:210,padding:12},
  error:{fontSize:12,color:colors.error,marginTop:8},





  promptControls:{minHeight:56,flexDirection:'row',flexWrap:'wrap',alignItems:'center',justifyContent:'center',gap:8,paddingHorizontal:12,borderBottomWidth:1,borderBottomColor:colors.outlineVariant,backgroundColor:colors.surface},
  controlGroup:{flexDirection:'row',alignItems:'center',gap:2},
  controlValue:{ ...materialType.labelMedium, minWidth:38,textAlign:'center',color:colors.onSurface },
  promptScroll:{flex:1},
  promptBody:{paddingHorizontal:25,paddingVertical:28},
  scriptText:{color:colors.onSurface,fontWeight:'500'},
  promptFooter:{flexDirection:'row',justifyContent:'center',flexWrap:'wrap',gap:10,padding:14,paddingBottom:18,borderTopWidth:1,borderTopColor:colors.outlineVariant,backgroundColor:colors.surface},
});
