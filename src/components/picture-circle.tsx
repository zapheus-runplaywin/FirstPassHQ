import { StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/icon';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/lib/auth';
import { useFeature } from '@/lib/club';
import { shownPictureEmoji, usePictureEmojis } from '@/lib/picture-emoji';

/**
 * The signed-in member's own emoji picture as it shows now, or null for the
 * plain icon: none picked, or under 18 with the club's switch off. Asked of
 * the database like anyone's (which keeps the rule too), so an app on a
 * database from before emoji pictures shows the icon (src/lib/picture-emoji.ts).
 */
export function useMyPictureEmoji(): string | null {
  const { profile } = useAuth();
  const under18 = useFeature('pictureEmojiUnder18');
  const picked = usePictureEmojis([profile?.id]).get(profile?.id ?? '') ?? null;
  return profile ? shownPictureEmoji({ ...profile, picture_emoji: picked }, under18) : null;
}

/**
 * The member's own round circle: their emoji picture, or a person icon in the
 * club's colour when they have none. Screen readers skip it; the name or
 * button beside it says what it is.
 */
export function PictureCircle({ emoji, size = 48 }: { emoji: string | null; size?: number }) {
  const theme = useTheme();
  return (
    <View
      testID={emoji ? 'picture-emoji' : 'picture-icon'}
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
      {emoji ? (
        <Text allowFontScaling={false} style={{ fontSize: size * 0.55, lineHeight: size * 0.75 }}>
          {emoji}
        </Text>
      ) : (
        <Icon name="user" size={size / 2} color={theme.tint} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
