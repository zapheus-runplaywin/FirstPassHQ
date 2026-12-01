import { type StyleProp, type TextStyle } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { clubHeart, type ReactionKey } from '@/lib/chat-reactions';
import { useClub } from '@/lib/club';

/**
 * A reaction as it shows on a chip, the bar and a post's own page. The heart
 * is the built-in coloured heart nearest the club's brand colour, or red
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
  const { profile } = useClub();
  return (
    <ThemedText style={style}>
      {reactionKey === 'heart' ? clubHeart(profile?.hero_colour) : emoji}
    </ThemedText>
  );
}
