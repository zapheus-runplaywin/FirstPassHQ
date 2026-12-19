import { StyleSheet, Text, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Icon } from '@/components/icon';
import { BrandFonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/lib/auth';
import { useFeature } from '@/lib/club';
import { initials } from '@/lib/message-list';
import { shownPictureEmoji, usePictureEmojis } from '@/lib/picture-emoji';

/**
 * The signed-in member's own emoji picture as it shows now, or null for
 * their initials: none
 * picked, or under 18 with the club's switch off. Asked of the database like
 * anyone's (which keeps the rule too), so an app on a database from before
 * pictures shows initials (src/lib/picture-emoji.ts).
 */
export function useMyPictureEmoji(): string | null {
  const { profile } = useAuth();
  const under18 = useFeature('pictureEmojiUnder18');
  const picked = usePictureEmojis([profile?.id]).get(profile?.id ?? '') ?? null;
  return profile ? shownPictureEmoji({ ...profile, picture_emoji: picked }, under18) : null;
}

/**
 * A member's picture on its own, with no circle round it, filling the space a
 * circle would take (Matt, 19 December 2026: "Allow the avatar to be bigger
 * without the circle if it is an emoji").
 * Screen readers skip it; the name beside it says who it is.
 */
export function BarePicture({ emoji, size, testID }: { emoji: string; size: number; testID?: string }) {
  return (
    <View
      testID={testID}
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      aria-hidden
      style={[styles.bare, { width: size, height: size }]}>
      <Text allowFontScaling={false} style={{ fontSize: size * 0.84, lineHeight: size * 1.05 }}>
        {emoji}
      </Text>
    </View>
  );
}

/**
 * The member's own picture before their name: their emoji, bigger and with
 * no circle; otherwise a round circle in the club's colour
 * with their initials (first and last name), or a person icon while their
 * name isn't known.
 */
export function PictureCircle({
  emoji,
  name,
  size = 48,
}: {
  emoji: string | null;
  /** The name for the initials; the signed-in member's full name unless given. */
  name?: string | null;
  size?: number;
}) {
  const theme = useTheme();
  const { profile } = useAuth();
  if (emoji) return <BarePicture emoji={emoji} size={size} testID="picture-emoji" />;
  const letters = initials(name ?? profile?.full_name);
  return (
    <View
      testID={letters ? 'picture-initials' : 'picture-icon'}
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      aria-hidden
      style={[
        styles.circle,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          borderColor: theme.tint,
          backgroundColor: theme.backgroundElement,
        },
      ]}>
      {letters ? (
        <ThemedText
          allowFontScaling={false}
          style={[styles.initials, { fontSize: size * 0.36, lineHeight: size * 0.5 }]}>
          {letters}
        </ThemedText>
      ) : (
        <Icon name="user" size={size / 2} color={theme.tint} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bare: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  circle: {
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    fontFamily: BrandFonts.bold,
  },
});
