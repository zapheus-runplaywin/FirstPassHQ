import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { PictureCircle, useMyPictureEmoji } from '@/components/picture-circle';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Button, ErrorText } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/lib/auth';
import { useFeature, useOwnClubLogo } from '@/lib/club';
import {
  canPickPictureEmoji,
  CLUB_LOGO_PICTURE,
  PICTURE_EMOJI,
  savePictureEmoji,
} from '@/lib/picture-emoji';

/**
 * Your picture, opened from Me: pick an emoji from the set list, or the
 * club's logo once the club has one, to show before your name on Today and
 * Me and beside your name in Messages and chat groups, in place of the
 * circle with your initials; or take it away (UI-13). A tap saves it at once. Members under
 * 18 reach it only while the club's switch is on; the database checks again.
 */
export default function MyPictureScreen() {
  const theme = useTheme();
  const { profile } = useAuth();
  const under18 = useFeature('pictureEmojiUnder18');
  const current = useMyPictureEmoji();
  const clubLogo = useOwnClubLogo();
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!canPickPictureEmoji(profile, under18)) {
    return (
      <Screen>
        <ThemedText type="small" themeColor="textSecondary">
          Your club hasn’t turned on emoji pictures for members under 18.
        </ThemedText>
      </Screen>
    );
  }

  async function pick(emoji: string | null) {
    setSaving(emoji ?? 'none');
    setError(null);
    const refused = await savePictureEmoji(emoji);
    // Saving forgets the pictures on this phone, so every circle asks again.
    if (refused) setError(refused);
    setSaving(null);
  }

  return (
    <Screen>
      <View style={styles.now}>
        <PictureCircle emoji={current} size={72} />
        <ThemedText type="small" themeColor="textSecondary" style={styles.nowText}>
          Shown beside your name on Today and in Messages, to people who already get your
          messages. Tap one to use it. With none, your initials show.
        </ThemedText>
      </View>

      <View style={styles.grid} accessibilityRole="radiogroup" accessibilityLabel="Pictures">
        {clubLogo ? (
          <Pressable
            testID="picture-club"
            accessibilityRole="radio"
            accessibilityState={{ checked: current === CLUB_LOGO_PICTURE, disabled: saving !== null }}
            accessibilityLabel="The club’s logo"
            disabled={saving !== null}
            onPress={() => pick(CLUB_LOGO_PICTURE)}
            style={({ pressed }) => [
              styles.choice,
              {
                borderColor: current === CLUB_LOGO_PICTURE ? theme.tint : 'transparent',
                backgroundColor:
                  current === CLUB_LOGO_PICTURE || pressed ? theme.backgroundSelected : theme.backgroundElement,
              },
            ]}>
            <Image source={clubLogo} contentFit="contain" style={styles.logo} />
          </Pressable>
        ) : null}
        {PICTURE_EMOJI.map((emoji) => {
          const chosen = emoji === current;
          return (
            <Pressable
              key={emoji}
              testID={`picture-${emoji}`}
              accessibilityRole="radio"
              accessibilityState={{ checked: chosen, disabled: saving !== null }}
              accessibilityLabel={emoji}
              disabled={saving !== null}
              onPress={() => pick(emoji)}
              style={({ pressed }) => [
                styles.choice,
                {
                  borderColor: chosen ? theme.tint : 'transparent',
                  backgroundColor: chosen || pressed ? theme.backgroundSelected : theme.backgroundElement,
                },
              ]}>
              <Text allowFontScaling={false} style={styles.emoji}>
                {emoji}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {error ? <ErrorText>{error}</ErrorText> : null}

      {current ? (
        <Button
          title="Take my picture away"
          variant="secondary"
          busy={saving === 'none'}
          onPress={() => pick(null)}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  now: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  nowText: {
    flex: 1,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  choice: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 34,
    height: 34,
  },
  emoji: {
    fontSize: 28,
    lineHeight: 36,
  },
});
