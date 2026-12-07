import { Linking, StyleSheet, View } from 'react-native';

import { CardGrid } from '@/components/columns';
import { FeatureCard } from '@/components/home/feature-card';
import { Screen } from '@/components/screen';
import { StatusLine } from '@/components/status-line';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { useClub, useFeature } from '@/lib/club';
import { rolesOf } from '@/lib/roles';
import { videosFor, videoUrl } from '@/lib/videos';

/**
 * Video tutorials, from Help in the Me tab: short videos that each walk
 * through one process, grouped by who they're for (everyone, coaches). Each
 * card opens the video in the phone's browser, which plays it as it
 * downloads. Admins always see every video; members see the ones for their
 * roles once an admin turns on Video tutorials in Club features, and only
 * videos about features the club has on (DOC-10).
 */
export default function VideoTutorialsScreen() {
  const { profile, isAdmin } = useAuth();
  const on = useFeature('videoTutorials');
  const { features } = useClub();
  const groups = profile ? videosFor(rolesOf(profile), { admin: isAdmin, on, features }) : [];

  return (
    <Screen>
      <ThemedText type="small" themeColor="textSecondary">
        Each video walks through one job from start to finish, with made-up people. It opens in
        your browser and needs the internet. The words are on screen, so you can watch with the
        sound off.
      </ThemedText>
      {!on ? (
        <StatusLine text="Only admins see these until you turn on Video tutorials in Club features." />
      ) : null}
      {groups.map((group) => (
        <View key={group.audience} style={styles.section}>
          {groups.length > 1 ? (
            <ThemedText type="smallBold" accessibilityRole="header">
              {group.title}
            </ThemedText>
          ) : null}
          <CardGrid gap={Spacing.two}>
            {group.videos.map((video) => (
              <FeatureCard
                key={video.file}
                icon="video"
                title={video.title}
                detail={`${video.detail} ${video.length}.`}
                onPress={() => {
                  Linking.openURL(videoUrl(video)).catch(() => {});
                }}
              />
            ))}
          </CardGrid>
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: Spacing.two,
  },
});
