/**
 * A Christmas, New Year or birthday card on Today (UI-21), drawn like the
 * game day card (src/components/home/game-day-card.tsx) with a strip of the
 * day's own colours. It only says something: there is nothing to tap, like,
 * send or answer.
 */
import { StyleSheet, View } from 'react-native';

import { BarePicture } from '@/components/picture-circle';
import { ThemedText } from '@/components/themed-text';
import { BrandFonts, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { Celebration } from '@/lib/celebrations';

const LOOKS: Record<Celebration['kind'], { emoji: string; strip: readonly string[] }> = {
  christmas: { emoji: '🎄', strip: ['#C62828', '#2E7D32'] },
  newYear: { emoji: '🎆', strip: ['#F1C40F', '#5E35B1', '#1E88E5'] },
  birthday: { emoji: '🎂', strip: ['#E91E63', '#FB8C00', '#F1C40F', '#43A047', '#1E88E5'] },
};

/** How many blocks of colour the strip has, whatever the day. */
const STRIP_BLOCKS = 15;

export function CelebrationCard({ celebration }: { celebration: Celebration }) {
  const theme = useTheme();
  const { emoji, strip } = LOOKS[celebration.kind];
  const { eyebrow, title, countdown, note } = celebration;
  return (
    <View
      accessible
      accessibilityLabel={[eyebrow, title, countdown ? `${countdown} ${note}` : note].join('. ')}
      testID={`celebration-${celebration.key}`}
      style={[styles.card, { backgroundColor: theme.backgroundElement }]}>
      <View style={styles.strip}>
        {Array.from({ length: STRIP_BLOCKS }, (_, i) => (
          <View key={i} style={[styles.block, { backgroundColor: strip[i % strip.length] }]} />
        ))}
      </View>
      <View style={styles.body}>
        <View style={styles.words}>
          <ThemedText type="smallBold" themeColor="textSecondary" style={styles.eyebrow}>
            {eyebrow}
          </ThemedText>
          <ThemedText style={styles.title}>{title}</ThemedText>
          {countdown ? (
            <View style={styles.countdown}>
              <ThemedText style={styles.big}>{countdown}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {note}
              </ThemedText>
            </View>
          ) : (
            <ThemedText type="small" themeColor="textSecondary">
              {note}
            </ThemedText>
          )}
        </View>
        <BarePicture emoji={emoji} size={64} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Beside a taller card, it fills the same height.
  card: {
    flexGrow: 1,
    borderRadius: 16,
    overflow: 'hidden',
  },
  strip: {
    flexDirection: 'row',
    height: 6,
  },
  block: {
    flex: 1,
  },
  body: {
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
  },
  words: {
    flex: 1,
    minWidth: 0,
    gap: Spacing.one,
  },
  eyebrow: {
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  title: {
    fontFamily: BrandFonts.extraBold,
    fontSize: 24,
    lineHeight: 30,
  },
  countdown: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    columnGap: Spacing.two,
  },
  big: {
    fontFamily: BrandFonts.extraBold,
    fontSize: 38,
    lineHeight: 44,
  },
});
