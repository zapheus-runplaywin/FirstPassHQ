import { router } from 'expo-router';
import { Linking, StyleSheet, View } from 'react-native';

import { CardGrid } from '@/components/columns';
import { FeatureCard } from '@/components/home/feature-card';
import { Screen } from '@/components/screen';
import { StatusLine } from '@/components/status-line';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { rolesOf } from '@/lib/roles';
import { useVideoGroups, useVideoTitles } from '@/lib/use-videos';
import { progressLine, resumeIndex, splitGroups, useVideoProgress } from '@/lib/video-playlist';
import { canPlayVideosInApp } from '@/lib/video-support';
import { videoUrl, type VideoGroup, type VideoTutorial } from '@/lib/videos';

/**
 * Video tutorials, from the top of Help in the Me tab: short videos that each
 * walk through one process, grouped by who they're for. Each group is a
 * playlist that plays in the app (DOC-11): tap a video to start there, or a
 * group's Continue line to pick up where you got to. A member's own groups
 * (For everyone, and those for their roles and titles) are open; the rest,
 * which only admins have, are one row each, so the admin list stays short.
 * Admins always see every video; members see theirs once an admin turns on
 * Video tutorials in Club features, and only videos about features the club
 * has on (DOC-10). A build without the player opens each video in the
 * browser instead.
 */
export default function VideoTutorialsScreen() {
  const { profile } = useAuth();
  const { groups, on } = useVideoGroups();
  const titles = useVideoTitles();
  const progress = useVideoProgress(profile?.id);
  const inApp = canPlayVideosInApp();
  const { open, folded } = splitGroups(groups, profile ? rolesOf(profile) : [], titles);

  const play = (group: VideoGroup, video?: VideoTutorial) => {
    const at = video ? group.videos.indexOf(video) : resumeIndex(group.videos, progress, group.audience);
    if (!inApp) {
      Linking.openURL(videoUrl(group.videos[at])).catch(() => {});
      return;
    }
    router.push({
      pathname: '/video-tutorials/play',
      params: { group: group.audience, file: group.videos[at].file },
    });
  };

  return (
    <Screen>
      <ThemedText type="small" themeColor="textSecondary">
        {inApp
          ? 'Each video walks through one job from start to finish, with made-up people, and plays here in the app. Each group plays in order, one after the other, and this phone remembers where you got to. The words are on screen, so you can watch with the sound off.'
          : 'Each video walks through one job from start to finish, with made-up people. It opens in your browser and needs the internet. The words are on screen, so you can watch with the sound off.'}
      </ThemedText>
      {!on ? (
        <StatusLine text="Only admins see these until you turn on Video tutorials in Club features." />
      ) : null}

      {open.map((group) => {
        const at = resumeIndex(group.videos, progress, group.audience);
        const started = group.videos.some((video) => progress.watched.includes(video.file)) || !!progress.last[group.audience];
        return (
          <View key={group.audience} style={styles.section}>
            {groups.length > 1 ? (
              <ThemedText type="smallBold" accessibilityRole="header">
                {group.title}
              </ThemedText>
            ) : null}
            {group.videos.length > 1 ? (
              <FeatureCard
                icon="play"
                title={started ? `Continue: ${group.videos[at].title}` : 'Play all, from video 1'}
                detail={progressLine(group, progress)}
                onPress={() => play(group)}
              />
            ) : null}
            <CardGrid gap={Spacing.two}>
              {group.videos.map((video) => (
                <FeatureCard
                  key={video.file}
                  icon="video"
                  title={video.title}
                  detail={`${video.detail} ${video.length}${progress.watched.includes(video.file) ? ', watched' : ''}.`}
                  onPress={() => play(group, video)}
                />
              ))}
            </CardGrid>
          </View>
        );
      })}

      {folded.length > 0 ? (
        <View style={styles.section}>
          <ThemedText type="smallBold" accessibilityRole="header">
            For other roles
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            What members in other roles see. Each opens as a playlist, where you can pick any video.
          </ThemedText>
          <CardGrid gap={Spacing.two}>
            {folded.map((group) => (
              <FeatureCard
                key={group.audience}
                icon="video"
                title={group.title}
                detail={progressLine(group, progress)}
                onPress={() => play(group)}
              />
            ))}
          </CardGrid>
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: Spacing.two,
  },
});
