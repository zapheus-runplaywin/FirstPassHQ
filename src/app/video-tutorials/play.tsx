import { Stack, useLocalSearchParams } from 'expo-router';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { useAuth } from '@/lib/auth';
import { useVideoGroups } from '@/lib/use-videos';
import { useVideoProgress } from '@/lib/video-playlist';
import { canPlayVideosInApp } from '@/lib/video-support';

/**
 * One group of video tutorials, playing in the app as a playlist from the
 * video chosen (DOC-11). Only groups the member is offered open here, so a
 * link can't reach a video the list wouldn't show them.
 */
export default function VideoPlaylistScreen() {
  const { group: audience, file } = useLocalSearchParams<{ group?: string; file?: string }>();
  const { profile } = useAuth();
  const { groups } = useVideoGroups();
  const progress = useVideoProgress(profile?.id);
  const group = groups.find((g) => g.audience === audience);

  if (!group || !canPlayVideosInApp()) {
    return (
      <Screen>
        <ThemedText type="small" themeColor="textSecondary">
          This video isn’t available. Go back to Video tutorials to choose another.
        </ThemedText>
      </Screen>
    );
  }

  // Loaded only here, so a build without the video player never loads it.
  const { VideoPlaylistPlayer } =
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    require('@/components/video-playlist-player') as typeof import('@/components/video-playlist-player');
  const start = Math.max(0, group.videos.findIndex((video) => video.file === file));

  return (
    <Screen>
      <Stack.Screen options={{ title: group.title }} />
      <VideoPlaylistPlayer key={group.audience} group={group} start={start} progress={progress} />
    </Screen>
  );
}
