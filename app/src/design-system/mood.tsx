import { Pressable, StyleSheet, Text as NativeText, View } from 'react-native';

import { Text } from './text';
import { Colors, MinTouchTarget, MoodColors, Spacing } from './tokens';
import { FontFamily } from './typography';

export type Mood = 'bad' | 'neutral' | 'good';

export const MoodIcons: Record<Mood, string> = { bad: '😞', neutral: '😐', good: '😄' };
export const MoodLabels: Record<Mood, string> = { bad: 'Ruim', neutral: 'Neutro', good: 'Bom' };
const MOODS: Mood[] = ['bad', 'neutral', 'good'];

// "Como está sendo seu dia hoje?": três rostos grandes, soltos sobre o fundo. O escolhido ganha um
// círculo da cor com que o dia aparece no calendário, com borda Dark, e o rótulo no peso dos
// títulos: a escolha se vê sem depender da cor.
export function MoodPicker({ value, onChange, disabled = false }: {
  value: Mood | null; onChange: (mood: Mood) => void; disabled?: boolean;
}) {
  return (
    <View style={styles.picker}>
      <Text variant="h5" style={styles.title}>Como está sendo seu dia hoje?</Text>
      <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel="Humor de hoje">
        {MOODS.map((mood) => {
          const checked = value === mood;
          return (
            <Pressable key={mood} accessibilityRole="radio" accessibilityLabel={MoodLabels[mood]}
              accessibilityState={{ checked, disabled }} aria-checked={checked} disabled={disabled}
              onPress={() => onChange(mood)}
              style={({ pressed }) => [styles.option, (pressed || disabled) && styles.dim]}>
              <View style={[styles.circle, checked && { backgroundColor: MoodColors[mood], borderColor: Colors.text }]}>
                <NativeText style={styles.face} accessible={false}>{MoodIcons[mood]}</NativeText>
              </View>
              <Text variant="small" style={checked && styles.chosen}>{MoodLabels[mood]}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text variant="small" color="textSecondary" style={styles.title}>Seu profissional vê o humor marcado no calendário.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  picker: { gap: Spacing.two },
  title: { textAlign: 'center' },
  row: { flexDirection: 'row', gap: Spacing.two },
  option: { flex: 1, minHeight: MinTouchTarget, alignItems: 'center', gap: Spacing.half },
  // A borda transparente reserva o espaço: escolher não empurra o rótulo.
  circle: { width: 56, height: 56, borderRadius: 28, borderWidth: 2, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  chosen: { fontFamily: FontFamily.heading },
  dim: { opacity: 0.6 },
  face: { fontSize: 32, lineHeight: 42 },
});
