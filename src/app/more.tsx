import type { ComponentProps } from 'react';
import { AppText as Text } from '../ui/AppText';
import { useRouter } from 'expo-router';
import { SecondaryBackButton } from '../ui/SecondaryBackButton';
import { MaterialSymbol } from '../ui/MaterialSymbol';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { materialType, materialStyles, ThemeColors, useAppTheme } from '../ui/theme';

const tools: { title: string; subtitle: string; route: '/reminders' | '/calendar' | '/reports' | '/activity'; icon: ComponentProps<typeof MaterialSymbol>['name'] }[] = [
  { title: 'Reminders', subtitle: 'Alerts for your schedule and follow-ups', route: '/reminders', icon: 'notifications' },
  { title: 'Calendar', subtitle: 'View the month and meeting days', route: '/calendar', icon: 'calendar_today' },
  { title: 'Reports', subtitle: 'Summary of ministry time and activity', route: '/reports', icon: 'bar_chart' },
  { title: 'Activity', subtitle: 'Review logged field service sessions', route: '/activity', icon: 'history' },
];

export default function MoreScreen() {
  const { colors } = useAppTheme();
  const styles = createStyles(colors);
  const router = useRouter();
  return <SafeAreaView style={styles.safe} edges={['top']}><ScrollView contentContainerStyle={styles.content}>
    <View style={styles.header}>
      <SecondaryBackButton compactOnly />
      <View style={styles.headingGroup}>
        <Text accessibilityRole="header" style={styles.heading}>More</Text>
        <Text style={styles.subtitle}>More tools for your organizer.</Text>
      </View>
    </View>
    <View style={styles.grid}>{tools.map((tool) => <Pressable key={tool.route} accessibilityRole="button" accessibilityLabel={tool.title} onPress={() => router.push(tool.route)} style={styles.card}>
      <View style={styles.iconBox}><MaterialSymbol name={tool.icon} size={20} color={colors.primary} /></View><View style={styles.cardBody}><Text style={styles.title}>{tool.title}</Text><Text style={styles.description}>{tool.subtitle}</Text></View><MaterialSymbol name="chevron_right" size={17} color={colors.onSurfaceVariant} />
    </Pressable>)}</View>
  </ScrollView></SafeAreaView>;
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  safe:{flex:1,backgroundColor:colors.background},
  content: materialStyles.page,
  header: materialStyles.pageHeader,
  headingGroup:{flex:1},
  heading: { ...materialStyles.headline, color: colors.onSurface },
  subtitle: { ...materialStyles.body, color: colors.onSurfaceVariant, marginTop: 4 },
  grid:{gap:9,marginTop:17},
  card:{minHeight:71,flexDirection:'row',alignItems:'center',gap:10,padding:11,borderRadius:17,borderWidth:1,borderColor:colors.outlineVariant,backgroundColor:colors.surface},
  iconBox:{width:42,height:42,borderRadius:14,alignItems:'center',justifyContent:'center',backgroundColor:colors.secondaryContainer},
  cardBody:{flex:1},
  title:{ ...materialType.titleMedium, color:colors.onSurface },
  description:{ ...materialType.bodySmall, color:colors.onSurfaceVariant,marginTop:4 },
});
