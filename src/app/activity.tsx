import { AppText as Text } from '../ui/AppText';
import { useRouter } from 'expo-router';
import { MaterialSymbol } from '../ui/MaterialSymbol';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTracker } from '../state/TrackerContext';
import { formatDayLabel, formatDuration } from '../ui/format';
import { materialStyles, ThemeColors, useAppTheme } from '../ui/theme';

export default function ActivityScreen() {
  const { colors } = useAppTheme();
  const styles = createStyles(colors);
  const router = useRouter();
  const { sessions } = useTracker();

  return <SafeAreaView style={styles.safe} edges={['top']}>
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Pressable accessibilityLabel="Go back" onPress={() => router.back()} style={styles.back}><MaterialSymbol name="arrow_back" size={21} color={colors.onSurface}/></Pressable>
        <View style={styles.titleGroup}><Text accessibilityRole="header" style={styles.heading}>Recent activity</Text><Text style={styles.subtitle}>All your logged field service sessions.</Text></View>
      </View>
      {sessions.length ? sessions.map((session) => <View key={session.id} style={styles.card}>
        <View style={styles.icon}><MaterialSymbol name="eco" size={19} color={colors.primary}/></View>
        <View style={styles.body}>
          <Text style={styles.date}>{formatDayLabel(session.service_date)}</Text>
          <Text style={styles.meta}>{session.placements} placements · {session.videos} videos</Text>
          <Text style={styles.meta}>{session.return_visits} return visits · {session.bible_studies} Bible studies</Text>
        </View>
        <Text style={styles.duration}>{formatDuration(session.duration_seconds)}</Text>
      </View>) : <View style={styles.empty}><View style={styles.icon}><MaterialSymbol name="schedule" size={20} color={colors.primary}/></View><Text style={styles.emptyTitle}>No activity yet</Text><Text style={styles.meta}>Your saved field service sessions will appear here.</Text></View>}
      <Text style={styles.privacy}><MaterialSymbol name="lock" size={12} color={colors.onSurfaceVariant}/>  Saved on your device</Text>
    </ScrollView>
  </SafeAreaView>;
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  safe:{flex:1,backgroundColor:colors.background},
  content: materialStyles.page,
  header:{minHeight:72,flexDirection:'row',alignItems:'center',gap:12},
  back:{width:40,height:40,borderRadius:14,alignItems:'center',justifyContent:'center',backgroundColor:colors.surface,borderWidth:1,borderColor:colors.outlineVariant},
  titleGroup:{flex:1},
  heading: { ...materialStyles.headline, color: colors.onSurface },
  subtitle: { ...materialStyles.body, color: colors.onSurfaceVariant, marginTop: 4 },
  card:{flexDirection:'row',alignItems:'center',gap:11,padding:14,marginBottom:9,borderRadius:17,borderWidth:1,borderColor:colors.outlineVariant,backgroundColor:colors.surface},
  icon:{width:39,height:39,borderRadius:14,alignItems:'center',justifyContent:'center',backgroundColor:colors.secondaryContainer},
  body:{flex:1},
  date:{fontSize:13,fontWeight:'700',color:colors.onSurface},
  meta:{fontSize:10,color:colors.onSurfaceVariant,marginTop:4},
  duration:{fontSize:12,fontWeight:'700',color:colors.onSurface},
  empty:{padding:24,alignItems:'center',gap:8,borderRadius:18,borderWidth:1,borderColor:colors.outlineVariant,backgroundColor:colors.surface},
  emptyTitle:{fontSize:14,fontWeight:'700',color:colors.onSurface},
  privacy:{fontSize:11,color:colors.onSurfaceVariant,alignSelf:'center',marginTop:18},
});
