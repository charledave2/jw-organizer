import { AppText as Text, AppTextInput as TextInput } from '../ui/AppText';
import { useCallback, useEffect, useState } from 'react';
import { MaterialSymbol } from '../ui/MaterialSymbol';
import { CircularProgress } from '../ui/MaterialProgress';
import * as Location from 'expo-location';
import { KeyboardAvoidingView, Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getMinistryRecords, MinistryRecord, removeMinistryRecord, saveMinistryRecord } from '../data/database';
import { materialStyles, ThemeColors, useAppTheme } from '../ui/theme';
import { FilterRow, SearchInput } from '../ui/SearchFilters';
import { DateField } from '../ui/DateTimeFields';
import { plainText, RichTextEditor, RichTextPreview } from '../ui/RichTextEditor';

type RecordType = MinistryRecord['record_type'];
type CurrentLocation = { latitude: number; longitude: number; address: string; city?: string; place?: string };
const locationPrefix = 'GPS1:';
const blank = (type: RecordType) => ({ record_type:type, name:'', location:'', contact:'', material:'', progress:'', notes:'', next_date:'' });
const encodeLocation = (location: CurrentLocation) => locationPrefix + JSON.stringify(location);
const decodeLocation = (value: string): CurrentLocation | null => {
  if (!value.startsWith(locationPrefix)) return null;
  try {
    const parsed = JSON.parse(value.slice(locationPrefix.length));
    if (Number.isFinite(parsed.latitude) && Number.isFinite(parsed.longitude) && typeof parsed.address === 'string') return parsed;
  } catch { /* Older or malformed location values remain available in the form. */ }
  return null;
};
const plusCode = (value: string) => /^[23456789CFGHJMPQRVWX]{4,8}\+[23456789CFGHJMPQRVWX]{2,3}$/i.test(value.trim());
const regions = new Set(['central luzon','calabarzon','metro manila','national capital region','ilocos region','cagayan valley','bicol region','mimaropa','western visayas','central visayas','eastern visayas','zamboanga peninsula','northern mindanao','davao region','soccsksargen','caraga','cordillera administrative region','bangsamoro autonomous region']);
const shortAddress = (value: string) => value.split(',').map((part)=>part.trim()).filter((part)=>part&&!plusCode(part)&&part.toLocaleLowerCase()!=='philippines'&&!regions.has(part.toLocaleLowerCase())&&!/^\d{4,}$/.test(part)).slice(0,2).join(', ');
const locationLabel = (value: string) => {
  const point=decodeLocation(value);
  if(!point)return value?'Saved location':'No location added';
  const concise=[point.city,point.place].filter((part):part is string=>typeof part==='string'&&Boolean(part.trim())&&!plusCode(part.trim())).filter((part,index,list)=>list.findIndex((candidate)=>candidate?.toLocaleLowerCase()===part.toLocaleLowerCase())===index).join(', ');
  return concise||shortAddress(point.address)||'Saved location';
};
const dateLabel = (key: string) => { if (!key) return 'No follow-up scheduled'; const [y,m,d] = key.split('-').map(Number); return new Date(y,m-1,d).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}); };
const localTodayKey = () => { const date=new Date(); return `${date.getFullYear()}-${`${date.getMonth()+1}`.padStart(2,'0')}-${`${date.getDate()}`.padStart(2,'0')}`; };

export default function RecordsScreen() {
  const { colors } = useAppTheme();
  const styles = createStyles(colors);
  const [type,setType]=useState<RecordType>('Bible study');
  const [items,setItems]=useState<MinistryRecord[]>([]);
  const [visible,setVisible]=useState(false);
  const [editing,setEditing]=useState<MinistryRecord|null>(null);
  const [form,setForm]=useState(blank('Bible study'));
  const [error,setError]=useState('');
  const [query,setQuery]=useState('');
  const [filter,setFilter]=useState<'all'|'followup'|'overdue'|'unscheduled'>('all');
  const [currentLocation,setCurrentLocation]=useState<CurrentLocation|null>(null);
  const [locationLoading,setLocationLoading]=useState(false);
  const [locationMessage,setLocationMessage]=useState('');
  const openLocation=(value:string)=>{
    const point=decodeLocation(value);
    if(!point)return;
    void Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${point.latitude},${point.longitude}`).catch(()=>{});
  };
  const refresh=useCallback(async()=>setItems(await getMinistryRecords(type)),[type]);
  useEffect(()=>{refresh();},[refresh]);
  const add=()=>{setEditing(null);setForm(blank(type));setCurrentLocation(null);setLocationMessage('');setError('');setVisible(true);};
  const edit=(item:MinistryRecord)=>{setEditing(item);setForm({record_type:item.record_type,name:item.name,location:item.location,contact:item.contact,material:item.material,progress:item.progress,notes:item.notes,next_date:item.next_date});setCurrentLocation(decodeLocation(item.location));setLocationMessage('');setError('');setVisible(true);};
  const captureLocation=async()=>{
    setLocationLoading(true);setError('');setLocationMessage('');
    try {
      const permission=await Location.requestForegroundPermissionsAsync();
      if(permission.status!=='granted'){setError('Allow location access to add the current address.');return;}
      const position=await Location.getCurrentPositionAsync({accuracy:Location.Accuracy.High});
      const {latitude,longitude}=position.coords;
      let address='';
      let cityName='';
      let placeName='';
      try {
        const [place]=await Location.reverseGeocodeAsync({latitude,longitude});
        if(place) {
          const street=place.streetNumber&&place.street?`${place.streetNumber} ${place.street}`:place.street;
          cityName=place.city||place.district||place.subregion||'';
          const candidate=street||(place.name&&!plusCode(place.name)?place.name:'')||(place.district&&place.district!==cityName?place.district:'');
          placeName=candidate&&candidate.toLocaleLowerCase()!==cityName.toLocaleLowerCase()?candidate:'';
          address=[cityName,placeName].filter(Boolean).join(', ');
        }
      } catch { /* Keep coordinates even when an address cannot be resolved. */ }
      const next={latitude,longitude,address:address||'Address lookup unavailable',city:cityName,place:placeName};
      setCurrentLocation(next);setForm((previous)=>({...previous,location:encodeLocation(next)}));
      if(!address)setLocationMessage('The GPS location was saved, but a city or place name could not be resolved.');
    } catch { setError('Could not get your current location. Check that device location is enabled and try again.'); }
    finally { setLocationLoading(false); }
  };
  const save=async()=>{if(!form.name.trim()){setError('Enter a name.');return;}if(form.next_date&&!/^\d{4}-\d{2}-\d{2}$/.test(form.next_date)){setError('Choose a valid date.');return;}await saveMinistryRecord({...form,name:form.name.trim(),location:currentLocation?encodeLocation(currentLocation):form.location},editing?.id);setItems(await getMinistryRecords(type));setVisible(false);};
  const field=(label:string,key:keyof typeof form,placeholder:string,multiline=false)=><View><Text style={styles.label}>{label}</Text><TextInput placeholder={placeholder} placeholderTextColor={colors.onSurfaceVariant} value={form[key]} onChangeText={(v)=>setForm({...form,[key]:v})} style={[styles.input,multiline&&styles.multiline]} multiline={multiline}/></View>;
  const visibleItems=items.filter((item)=>{
    const q=query.trim().toLocaleLowerCase();
    const matchesQuery=!q||[item.name,item.location,item.contact,item.material,item.progress,plainText(item.notes)].some((value)=>value.toLocaleLowerCase().includes(q));
    const overdue=Boolean(item.next_date)&&new Date(`${item.next_date}T00:00:00`).getTime()<new Date(`${localTodayKey()}T00:00:00`).getTime();
    const matchesFilter=filter==='all'||(filter==='followup'&&Boolean(item.next_date)&&!overdue)||(filter==='overdue'&&overdue)||(filter==='unscheduled'&&!item.next_date);
    return matchesQuery&&matchesFilter;
  });
  return <SafeAreaView style={styles.safe} edges={['top']}><KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':'height'}><ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
    <View style={styles.header}><View><Text accessibilityRole="header" style={styles.heading}>Records</Text><Text style={styles.subtitle}>Your Bible studies and return visits.</Text></View><Pressable accessibilityLabel="Add record" onPress={add} style={styles.addButton}><MaterialSymbol name="add" size={22} color={colors.onPrimaryContainer}/></Pressable></View>
    <View style={styles.tabs}>{(['Bible study','Return visit'] as const).map((value)=><Pressable key={value} accessibilityRole="tab" accessibilityState={{ selected: type === value }} onPress={()=>setType(value)} style={[styles.tab,type===value&&styles.tabActive]}><Text style={[styles.tabText,type===value&&styles.tabTextActive]}>{value==='Bible study'?'Bible studies':'Return visits'}</Text></Pressable>)}</View>
    <SearchInput value={query} onChangeText={setQuery} placeholder="Search people or topics"/><FilterRow options={[{value:'all',label:'All'},{value:'followup',label:'Follow-up scheduled'},{value:'overdue',label:'Overdue'},{value:'unscheduled',label:'No date'}]} value={filter} onChange={setFilter}/>
    {visibleItems.length ? visibleItems.map((item) => {
      const hasGps = Boolean(decodeLocation(item.location));
      return <View key={item.id} style={styles.card}>
        <View style={styles.personIcon}><MaterialSymbol name={type==='Bible study'?'menu_book':'chat'} size={19} color={colors.primary}/></View>
        <View style={styles.cardBody}>
          <Pressable accessibilityRole="button" accessibilityLabel={`Open ${item.name} record`} onPress={()=>edit(item)} style={styles.openRecordAction}>
            <Text style={styles.name} numberOfLines={1}>{item.name}</Text><Text style={styles.openRecordLabel}>Open record  ›</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={`Open ${item.name} location in Google Maps`} disabled={!hasGps} onPress={()=>openLocation(item.location)} style={styles.mapAction}>
            <MaterialSymbol name="location_on" size={15} color={hasGps?colors.primary:colors.onSurfaceVariant}/>
            <Text style={[styles.locationText,hasGps&&styles.locationLink]} numberOfLines={1}>{locationLabel(item.location)}</Text>
            {hasGps?<View style={styles.mapsBadge}><Text style={styles.mapsBadgeText}>Google Maps</Text><MaterialSymbol name="arrow_forward" size={12} color={colors.primary}/></View>:null}
          </Pressable>
          <Text style={styles.follow}>{dateLabel(item.next_date)}</Text>
          {item.record_type==='Bible study'&&item.material?<Text style={styles.extra}>{item.material}{item.progress?` · ${item.progress}`:''}</Text>:null}
          {item.notes?<RichTextPreview value={item.notes} style={styles.note} numberOfLines={2}/>:null}
        </View>
        <Pressable accessibilityLabel={`Delete ${item.name}`} onPress={async()=>{await removeMinistryRecord(item.id);refresh();}} style={styles.delete}><MaterialSymbol name="delete" size={17} color={colors.onSurfaceVariant}/></Pressable>
      </View>;
    }) : <View style={styles.empty}><MaterialSymbol name={type==='Bible study'?'menu_book':'chat'} size={26} color={colors.primary}/><Text style={styles.emptyTitle}>{query||filter!=='all'?'No matches':`No ${type==='Bible study'?'Bible studies':'return visits'} yet`}</Text><Text style={styles.meta}>{query||filter!=='all'?'Try another search or filter.':'Tap + to add a record.'}</Text></View>}
    <Text style={styles.privacy}><MaterialSymbol name="lock" size={12} color={colors.onSurfaceVariant}/>  Saved only on your device</Text>
  </ScrollView></KeyboardAvoidingView>
  <Modal visible={visible} animationType="slide" transparent onRequestClose={()=>setVisible(false)}><KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':'height'}><View style={styles.backdrop}><View style={styles.sheet}><View style={styles.handle}/><View style={styles.sheetHeader}><Text style={styles.sheetTitle}>{editing?'Edit record':`New ${type==='Bible study'?'Bible study':'return visit'}`}</Text><Pressable onPress={()=>setVisible(false)}><MaterialSymbol name="close" size={23} color={colors.onSurface}/></Pressable></View><ScrollView keyboardShouldPersistTaps="handled">
    {field('Name','name','Person name')}<Text style={styles.label}>GPS location</Text><Pressable disabled={!decodeLocation(currentLocation?encodeLocation(currentLocation):form.location)} onPress={()=>openLocation(currentLocation?encodeLocation(currentLocation):form.location)} style={styles.locationCard}><View style={styles.locationIcon}><MaterialSymbol name="location_on" size={18} color={colors.primary}/></View><View style={styles.locationBody}><Text style={styles.locationAddress} numberOfLines={2}>{locationLabel(currentLocation?encodeLocation(currentLocation):form.location)}</Text><Text style={styles.meta}>{decodeLocation(currentLocation?encodeLocation(currentLocation):form.location)?'Tap to open in Google Maps':'Capture a GPS location to add its city and place.'}</Text></View><MaterialSymbol name="open_in_new" size={17} color={colors.primary}/></Pressable><Pressable onPress={captureLocation} disabled={locationLoading} style={[styles.locationButton,locationLoading&&styles.locationButtonDisabled]}>{locationLoading?<CircularProgress label="Getting current location" size={18} color={colors.onPrimary} />:<MaterialSymbol name="my_location" size={17} color={colors.onPrimary}/>}<Text style={styles.locationButtonText}>{locationLoading?'Getting current location…':currentLocation?'Refresh GPS location':'Use current GPS location'}</Text></Pressable>{locationMessage?<Text style={styles.locationMessage}>{locationMessage}</Text>:null}{field('Contact details','contact','Phone or other contact')}
    {type==='Bible study'?<>{field('Study material','material','Publication or material')}{field('Progress','progress','Lesson or chapter')}</>:<>{field('Last discussion','material','Topic or scripture')}{field('Next step','progress','What should be followed up?')}</>}
    <DateField label="Next follow-up" value={form.next_date} onChange={(next_date) => setForm({ ...form, next_date })} /><Text style={styles.label}>Notes</Text><RichTextEditor value={form.notes} onChange={(notes)=>setForm({...form,notes})} placeholder="Conversation notes or reminders" minHeight={100}/>
    {error?<Text style={styles.error}>{error}</Text>:null}<Pressable onPress={save} style={styles.save}><Text style={styles.saveText}>Save record</Text></Pressable>
  </ScrollView></View></View></KeyboardAvoidingView></Modal>
  </SafeAreaView>;
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  safe:{flex:1,backgroundColor:colors.background},
  content: materialStyles.page,
  header:{minHeight:65,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  heading: { ...materialStyles.headline, color: colors.onSurface },
  subtitle: { ...materialStyles.body, color: colors.onSurfaceVariant, marginTop: 4 },
  addButton: { ...materialStyles.floatingButton, backgroundColor: colors.primaryContainer },
  tabs:{flexDirection:'row',backgroundColor:colors.surfaceContainer,borderRadius:15,padding:4,marginTop:16,marginBottom:14},
  tab:{flex:1,alignItems:'center',paddingVertical:10,borderRadius:12},
  tabActive: { backgroundColor: colors.secondaryContainer },
  tabText:{fontSize:12,color:colors.onSurfaceVariant,fontWeight:'600'},
  tabTextActive: { color: colors.onSecondaryContainer },
  card:{flexDirection:'row',alignItems:'flex-start',gap:11,padding:14,marginBottom:9,borderRadius:18,borderWidth:1,borderColor:colors.outlineVariant,backgroundColor:colors.surface},
  personIcon:{width:38,height:38,borderRadius:14,backgroundColor:colors.secondaryContainer,alignItems:'center',justifyContent:'center'},
  cardBody:{flex:1,minWidth:0},
  openRecordAction:{minHeight:27,flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:6},
  openRecordLabel:{fontSize:10,color:colors.primary,fontWeight:'600'},
  mapAction:{minHeight:32,flexDirection:'row',alignItems:'center',gap:6,marginTop:4},
  locationText:{flex:1,minWidth:0,fontSize:11,color:colors.onSurfaceVariant},
  mapsBadge:{flexDirection:'row',alignItems:'center',gap:4,paddingHorizontal:7,paddingVertical:5,borderRadius:10,backgroundColor:colors.secondaryContainer},
  mapsBadgeText:{fontSize:9,fontWeight:'700',color:colors.primary},
  name:{fontSize:14,fontWeight:'700',color:colors.onSurface},
  meta:{fontSize:11,color:colors.onSurfaceVariant,marginTop:4},
  locationLink:{color:colors.primary,fontWeight:'600'},
  follow:{fontSize:11,fontWeight:'600',color:colors.primary,marginTop:7},
  extra:{fontSize:11,color:colors.onSurface,marginTop:7},
  note:{fontSize:11,color:colors.onSurfaceVariant,marginTop:5,lineHeight:16},
  delete:{padding:5},
  empty:{padding:28,marginTop:5,alignItems:'center',gap:7,borderRadius:18,borderWidth:1,borderColor:colors.outlineVariant,backgroundColor:colors.surface},
  emptyTitle:{fontSize:14,fontWeight:'700',color:colors.onSurface},
  privacy:{fontSize:11,color:colors.onSurfaceVariant,alignSelf:'center',marginTop:20},
  backdrop:{flex:1,justifyContent:'flex-end',backgroundColor: colors.scrim},
  sheet: { ...materialStyles.sheet, maxHeight:'92%',paddingHorizontal:22,paddingTop:10,paddingBottom:26,backgroundColor: colors.surfaceContainerLow },
  handle:{width:36,height:4,borderRadius:2,backgroundColor:colors.outlineVariant,alignSelf:'center',marginBottom:18},
  sheetHeader:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:8},
  sheetTitle:{fontSize:19,fontWeight:'700',color:colors.onSurface},
  label:{fontSize:12,fontWeight:'600',color:colors.onSurface,marginTop:10,marginBottom:6},
  locationCard:{minHeight:67,flexDirection:'row',alignItems:'center',gap:10,padding:11,borderRadius:13,borderWidth:1,borderColor:colors.outlineVariant,backgroundColor:colors.background},
  locationIcon:{width:36,height:36,borderRadius:12,alignItems:'center',justifyContent:'center',backgroundColor:colors.secondaryContainer},
  locationBody:{flex:1},
  locationAddress:{fontSize:12,fontWeight:'700',color:colors.onSurface,lineHeight:17},
  locationButton:{minHeight:41,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:7,marginTop:8,borderRadius:12,backgroundColor:colors.primary},
  locationButtonDisabled:{opacity:.65},
  locationButtonText:{fontSize:11,fontWeight:'700',color:colors.onPrimary},
  locationMessage:{fontSize:10,color:colors.tertiary,marginTop:6,lineHeight:15},
  input: { ...materialStyles.outlinedField, borderColor: colors.outline, color: colors.onSurface, backgroundColor: colors.surface },
  multiline:{height:68,textAlignVertical:'top',paddingTop:10},
  error:{color:colors.error,fontSize:12,marginTop:8},
  save: { ...materialStyles.filledButton, backgroundColor: colors.primary, marginTop: 18 },
  saveText:{color:colors.onPrimary,fontWeight:'700',fontSize:14},
});
