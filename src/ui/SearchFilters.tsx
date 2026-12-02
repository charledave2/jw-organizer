import { AppText as Text, AppTextInput as TextInput } from './AppText';
import { MaterialSymbol } from './MaterialSymbol';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { ThemeColors, useAppTheme } from './theme';

export function SearchInput({ value, onChangeText, placeholder = 'Search…' }: { value: string; onChangeText: (value: string) => void; placeholder?: string }) {
  const { colors } = useAppTheme();
  const styles = createStyles(colors);
  return <View style={styles.search}>
    <MaterialSymbol name="search" size={22} color={colors.onSurfaceVariant} />
    <TextInput accessibilityLabel={placeholder} value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={colors.onSurfaceVariant} style={styles.input} returnKeyType="search" />
    {value ? <Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => onChangeText('')} style={styles.clear}><MaterialSymbol name="close" size={20} color={colors.onSurfaceVariant} /></Pressable> : null}
  </View>;
}

export function FilterRow<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (value: T) => void }) {
  const { colors } = useAppTheme();
  const styles = createStyles(colors);
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
    {options.map((option) => {
      const selected = value === option.value;
      return <Pressable key={option.value} accessibilityRole="button" accessibilityState={{ selected }} onPress={() => onChange(option.value)} style={[styles.filter, selected && styles.filterActive]}>
        {selected && <MaterialSymbol name="check" size={16} color={colors.onSecondaryContainer} />}
        <Text style={[styles.filterText, selected && styles.filterTextActive]}>{option.label}</Text>
      </Pressable>;
    })}
  </ScrollView>;
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  search: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, marginTop: 13, borderRadius: 28, backgroundColor: colors.surfaceContainerHighest },
  input: { flex: 1, minWidth: 0, paddingVertical: 12, color: colors.onSurface, fontSize: 15 },
  clear: { minHeight: 40, minWidth: 40, alignItems: 'center', justifyContent: 'center' },
  filters: { gap: 8, paddingTop: 12, paddingBottom: 10 },
  filter: { minHeight: 36, paddingHorizontal: 12, borderRadius: 8, flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: colors.outline },
  filterActive: { backgroundColor: colors.secondaryContainer, borderColor: colors.secondaryContainer },
  filterText: { fontSize: 13, fontWeight: '600', color: colors.onSurfaceVariant },
  filterTextActive: { color: colors.onSecondaryContainer },
});
