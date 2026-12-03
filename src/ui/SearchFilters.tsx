import { AppText as Text, AppTextInput as TextInput } from './AppText';
import { MaterialSymbol } from './MaterialSymbol';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { materialType, ThemeColors, useAppTheme } from './theme';

export function SearchInput({ value, onChangeText, placeholder = 'Search…' }: { value: string; onChangeText: (value: string) => void; placeholder?: string }) {
  const { colors } = useAppTheme();
  const styles = createStyles(colors);
  return <View style={styles.search}>
    <MaterialSymbol name="search" size={20} color={colors.onSurfaceVariant} />
    <View style={styles.inputArea}>
      {!value && (
        <View pointerEvents="none" aria-hidden style={styles.hint}>
          <Text numberOfLines={1} style={styles.hintText}>{placeholder}</Text>
        </View>
      )}
      <TextInput accessibilityLabel={placeholder} value={value} onChangeText={onChangeText}
        multiline={false} style={styles.input} returnKeyType="search" />
    </View>
    {value ? <Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => onChangeText('')} style={styles.clear}><MaterialSymbol name="close" size={20} color={colors.onSurfaceVariant} /></Pressable> : null}
  </View>;
}

export function FilterRow<T extends string>({ options, value, onChange, columns }: {
  options: { value: T; label: string }[]; value: T; onChange: (value: T) => void; columns?: 2 | 4;
}) {
  const { colors } = useAppTheme();
  const styles = createStyles(colors);
  const renderOption = (option: (typeof options)[number]) => {
    const selected = value === option.value;
    return <Pressable key={option.value} accessibilityRole="button" accessibilityLabel={option.label}
      aria-selected={selected} onPress={() => onChange(option.value)}
      style={[styles.filter, columns && styles.gridFilter, selected && styles.filterActive]}>
      {selected && !columns && <MaterialSymbol name="check" size={16} color={colors.onSecondaryContainer} />}
      <Text style={[styles.filterText, columns && styles.gridLabel, selected && styles.filterTextActive]}>{option.label}</Text>
    </Pressable>;
  };
  if (columns) {
    return <View style={styles.filters}>
      {Array.from({ length: Math.ceil(options.length / columns) }, (_, row) => (
        <View key={row} style={styles.filterGridRow}>
          {options.slice(row * columns, (row + 1) * columns).map(renderOption)}
        </View>
      ))}
    </View>;
  }
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
    {options.map(renderOption)}
  </ScrollView>;
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  search: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, marginTop: 11, borderRadius: 24, backgroundColor: colors.surfaceContainerHighest },
  inputArea: { flex: 1, minWidth: 0 },
  input: { ...materialType.bodyLarge, minHeight: 48, padding: 0, textAlignVertical: 'center', color: colors.onSurface },
  hint: { ...StyleSheet.absoluteFill, justifyContent: 'center' },
  hintText: { ...materialType.bodyLarge, color: colors.onSurfaceVariant },
  clear: { minHeight: 48, minWidth: 48, alignItems: 'center', justifyContent: 'center' },
  filters: { gap: 8, paddingTop: 12, paddingBottom: 10 },
  filterGridRow: { flexDirection: 'row', gap: 8 },
  gridFilter: { flex: 1, paddingHorizontal: 4, paddingVertical: 4 },
  gridLabel: { flexShrink: 1, textAlign: 'center' },
  filter: { minHeight: 48, minWidth: 48, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 8, flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: colors.outline },
  filterActive: { backgroundColor: colors.secondaryContainer, borderColor: colors.secondaryContainer },
  filterText: { ...materialType.labelLarge, color: colors.onSurfaceVariant },
  filterTextActive: { color: colors.onSecondaryContainer },
});
