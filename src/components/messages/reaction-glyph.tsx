import { StyleSheet, type StyleProp, type TextStyle } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { heartColour, type ReactionKey } from '@/lib/chat-reactions';
import { useClub } from '@/lib/club';

/**
 * A reaction as it shows on a chip, the bar and a post's own page. The heart
 * is a plain heart in the club's brand colour when it has one, otherwise red
 * (Matt, 1 December 2026); every other reaction is its emoji.
 */
export function ReactionGlyph({
  reactionKey,
  emoji,
  style,
}: {
  reactionKey: ReactionKey;
  emoji: string;
  style?: StyleProp<TextStyle>;
}) {
  const theme = useTheme();
  const { profile } = useClub();
  const colour =
    reactionKey === 'heart' ? heartColour(profile?.hero_colour, theme.backgroundElement) : undefined;
  return (
    <ThemedText
      style={[style, colour ? [styles.heart, { color: colour }] : null]}>
      {emoji}
    </ThemedText>
  );
}

const styles = StyleSheet.create({
  // The plain heart is drawn smaller than an emoji; this brings it to their size.
  heart: {
    fontWeight: '700',
    transform: [{ scale: 1.3 }],
  },
});
