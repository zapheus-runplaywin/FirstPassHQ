import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useLayoutWidth } from '@/hooks/use-layout';
import { useTheme } from '@/hooks/use-theme';

/** Between two answers. */
const GAP = 6;

/** The longest single word, "Stressed" in bold at 12pt, with the button's edges. */
const LONGEST_WORD = 54.5;
const EDGES = 2;

/**
 * Five answers fit across the screen without breaking a word: true on most
 * phones, false on the narrowest and when the member has set large text.
 */
export function fiveAcross(width: number, fontScale: number) {
  const each = (width - 2 * Spacing.four - 4 * GAP) / 5;
  return each - EDGES >= LONGEST_WORD * fontScale;
}

/**
 * A question with its five answers as word buttons, from the worst day to the
 * best. The athlete picks the words that fit, never a number: "stress 1"
 * could mean either end.
 */
export function CheckInScale({
  question,
  answers,
  value,
  onChange,
  disabled = false,
}: {
  question: string;
  answers: string[];
  /** The answer picked, from 1 (the first) to 5. */
  value: number | null;
  onChange: (value: number) => void;
  /** While a save is on its way. */
  disabled?: boolean;
}) {
  const theme = useTheme();
  const { fontScale } = useWindowDimensions();
  const oneRow = fiveAcross(useLayoutWidth(), fontScale);
  return (
    <View style={styles.section}>
      <ThemedText type="smallBold">{question}</ThemedText>
      <View style={[styles.scale, !oneRow && styles.wrap]}>
        {answers.map((label, index) => {
          const score = index + 1;
          const selected = value === score;
          return (
            <Pressable
              key={label}
              accessibilityRole="button"
              accessibilityLabel={label}
              accessibilityState={{ selected }}
              // Only while saving: Pressable adds it to what a screen reader hears.
              disabled={disabled ? true : undefined}
              onPress={() => onChange(score)}
              style={({ pressed }) => [
                styles.answer,
                oneRow ? styles.across : styles.loose,
                {
                  backgroundColor: selected
                    ? theme.accent
                    : pressed
                      ? theme.backgroundSelected
                      : theme.background,
                  borderColor: selected ? theme.accent : theme.outline,
                },
              ]}>
              <ThemedText
                type={selected ? 'smallBold' : 'small'}
                style={[styles.word, oneRow && styles.smallWord, selected && { color: theme.onAccent }]}>
                {label}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: Spacing.two,
  },
  scale: {
    flexDirection: 'row',
    gap: GAP,
  },
  wrap: {
    flexWrap: 'wrap',
  },
  answer: {
    minHeight: 52,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: Spacing.one,
    alignItems: 'center',
    justifyContent: 'center',
  },
  across: {
    flex: 1,
    minWidth: 0,
  },
  // As wide as its words, over two lines.
  loose: {
    flexGrow: 1,
    paddingHorizontal: 12,
  },
  word: {
    textAlign: 'center',
  },
  smallWord: {
    fontSize: 12,
    lineHeight: 16,
  },
});
