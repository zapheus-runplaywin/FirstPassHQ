/**
 * A Christmas, New Year or birthday card on Today (UI-21): Matt's picture for
 * the day, which says the greeting itself, with who it's for and the club
 * under it. It only says something: there is nothing to tap, like, send or
 * answer.
 */
import { Image, type ImageSource } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { BrandFonts, Spacing } from '@/constants/theme';
import { useWideLayout } from '@/hooks/use-layout';
import { useTheme } from '@/hooks/use-theme';
import type { Celebration } from '@/lib/celebrations';

/** Each picture in two shapes: 16:9, and square for a tall card on a phone. */
const PICTURES: Record<Celebration['kind'], { wide: ImageSource; square: ImageSource }> = {
  birthday: {
    wide: require('../../../assets/images/celebrations/birthday-wide.webp'),
    square: require('../../../assets/images/celebrations/birthday-square.webp'),
  },
  christmas: {
    wide: require('../../../assets/images/celebrations/christmas-wide.webp'),
    square: require('../../../assets/images/celebrations/christmas-square.webp'),
  },
  newYear: {
    wide: require('../../../assets/images/celebrations/new-year-wide.webp'),
    square: require('../../../assets/images/celebrations/new-year-square.webp'),
  },
};

export function CelebrationCard({
  celebration,
  tall = false,
}: {
  celebration: Celebration;
  /** Beside the game day card, which on a phone is about as tall as it is wide. */
  tall?: boolean;
}) {
  const theme = useTheme();
  const wide = useWideLayout();
  const { kind, greeting, title, note } = celebration;
  const square = tall && !wide;
  return (
    <View
      accessible
      accessibilityLabel={[greeting, title, note].join('. ')}
      testID={`celebration-${celebration.key}`}
      style={[styles.card, { backgroundColor: theme.backgroundElement }]}>
      <View style={styles.picture}>
        {/* The least room the picture takes. Beside a taller card it grows to fill it. */}
        <View style={square ? styles.leastSquare : styles.leastWide} />
        <Image
          source={PICTURES[kind][square ? 'square' : 'wide']}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          testID={square ? 'picture-square' : 'picture-wide'}
        />
      </View>
      <View style={styles.words}>
        <ThemedText style={styles.title}>{title}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {note}
        </ThemedText>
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
  picture: {
    flexGrow: 1,
  },
  leastWide: {
    width: '100%',
    aspectRatio: 16 / 9,
  },
  // A little shorter than square: nothing but background is lost.
  leastSquare: {
    width: '100%',
    aspectRatio: 5 / 4,
  },
  words: {
    padding: Spacing.three,
    gap: Spacing.half,
  },
  title: {
    fontFamily: BrandFonts.extraBold,
    fontSize: 20,
    lineHeight: 26,
  },
});
