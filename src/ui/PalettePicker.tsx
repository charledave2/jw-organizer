import { useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { AppText as Text } from './AppText';
import { MaterialSymbol } from './MaterialSymbol';
import { materialPalettes } from './materialPalettes';
import { materialType, useAppTheme } from './theme';

const gap = 8;

export function PalettePicker() {
  const { colors, mode, palette, setPalette } = useAppTheme();
  const { fontScale } = useWindowDimensions();
  const [gridWidth, setGridWidth] = useState(0);
  const minWidth = 96 * Math.max(1, fontScale);
  const columns = Math.min(materialPalettes.length, Math.max(1, Math.floor((gridWidth + gap) / (minWidth + gap))));
  const optionWidth = Math.floor((gridWidth - gap * (columns - 1)) / columns);
  return <View style={styles.section}>
    <Text accessibilityRole="header" style={[styles.heading, { color: colors.onSurface }]}>Color palette</Text>
    <View accessibilityRole="radiogroup" accessibilityLabel="Color palette" style={styles.grid}
      onLayout={({ nativeEvent }) => setGridWidth(nativeEvent.layout.width)}>
      {materialPalettes.map(({ id, label, ...scheme }) => {
        const selected = id === palette;
        const preview = scheme[mode];
        return <Pressable key={id} accessibilityRole="radio" accessibilityLabel={label} aria-checked={selected}
          onPress={() => { void setPalette(id); }}
          style={({ pressed }) => [styles.option, {
            width: gridWidth ? optionWidth : '100%',
            borderColor: selected ? colors.primary : colors.outlineVariant,
            backgroundColor: pressed ? colors.surfaceContainerHighest :
              selected ? colors.secondaryContainer : colors.surfaceContainerLow,
          }]}>
          <View aria-hidden style={[styles.swatches, { backgroundColor: preview.primary }]}>
            <View style={[styles.swatch, { backgroundColor: preview.primary }]} />
            <View style={[styles.swatch, { backgroundColor: preview.tertiaryContainer }]} />
            <View style={[styles.swatch, { backgroundColor: preview.primaryContainer }]} />
          </View>
          <View style={styles.labelRow}>
            <Text style={[styles.label, { color: selected ? colors.onSecondaryContainer : colors.onSurface }]}>{label}</Text>
            {selected && <MaterialSymbol name="check" size={15} color={colors.onSecondaryContainer} />}
          </View>
        </Pressable>;
      })}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  section: { marginTop: 14, gap: 10 },
  heading: { ...materialType.titleSmall },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap },
  option: { borderWidth: 1, borderRadius: 14, padding: 6, gap: 5 },
  swatches: { height: 22, borderRadius: 7, flexDirection: 'row', overflow: 'hidden' },
  swatch: { flex: 1 },
  labelRow: { minHeight: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { ...materialType.labelMedium, flexShrink: 1 },
});
