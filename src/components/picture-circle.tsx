import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Icon } from '@/components/icon';
import { BrandFonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/lib/auth';
import { useFeature, useOwnClubLogo } from '@/lib/club';
import { initials } from '@/lib/message-list';
import { CLUB_LOGO_PICTURE, shownPictureEmoji, usePictureEmojis } from '@/lib/picture-emoji';

/**
 * The signed-in member's own picture as it shows now (an emoji, or
 * CLUB_LOGO_PICTURE for the club's logo), or null for their initials: none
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
 * What a picked picture draws as, or null when it draws nothing and the
 * initials show: none picked, or the club's logo picked while the club has no
 * logo of its own.
 */
export function useShownPicture(
  picture: string | null | undefined,
): { emoji: string } | { logo: { uri: string } } | null {
  const logo = useOwnClubLogo();
  if (!picture) return null;
  if (picture === CLUB_LOGO_PICTURE) return logo ? { logo } : null;
  return { emoji: picture };
}

/**
 * A member's picture on its own, with no circle round it, filling the space a
 * circle would take (Matt, 19 December 2026: "Allow the avatar to be bigger
 * without the circle if it is an emoji"): the emoji, or the club's logo.
 * Screen readers skip it; the name beside it says who it is.
 */
export function BarePicture({
  shown,
  size,
  testID,
}: {
  shown: { emoji: string } | { logo: { uri: string } };
  size: number;
  testID?: string;
}) {
  return (
    <View
      testID={testID}
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      aria-hidden
      style={[styles.bare, { width: size, height: size }]}>
      {'emoji' in shown ? (
        <Text allowFontScaling={false} style={{ fontSize: size * 0.84, lineHeight: size * 1.05 }}>
          {shown.emoji}
        </Text>
      ) : (
        <Image
          testID="picture-club-logo"
          source={shown.logo}
          contentFit="contain"
          style={{ width: size, height: size }}
        />
      )}
    </View>
  );
}

/**
 * The member's own picture before their name: their emoji or the club's logo,
 * bigger and with no circle; otherwise a round circle in the club's colour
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
  const shown = useShownPicture(emoji);
  if (shown) {
    return (
      <BarePicture shown={shown} size={size} testID={'emoji' in shown ? 'picture-emoji' : 'picture-logo'} />
    );
  }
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
