import { useEvent, useEventListener } from 'expo';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useRef, useState } from 'react';
import { Linking, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Icon } from '@/components/icon';
import { StatusLine } from '@/components/status-line';
import { ThemedText } from '@/components/themed-text';
import { Button, Card } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { markWatched, nextIndex, rememberPlace, type VideoProgress } from '@/lib/video-playlist';
import { videoUrl, type VideoGroup } from '@/lib/videos';

/**
 * One group of video tutorials played as a playlist, in the app (DOC-11): the
 * video on top with the phone's own controls (full screen, scrubbing), then
 * where it is in the list with Previous and Next, then the list itself. When
 * a video ends it counts as watched and the next one starts on its own.
 *
 * Imported only by builds that have the video player (src/lib/video-support.ts).
 */
export function VideoPlaylistPlayer({
  group,
  start,
  progress,
}: {
  group: VideoGroup;
  start: number;
  progress: VideoProgress;
}) {
  const theme = useTheme();
  const { width, height } = useWindowDimensions();
  const videos = group.videos;
  const [index, setIndex] = useState(Math.min(Math.max(start, 0), videos.length - 1));
  const video = videos[index];

  // The member chose to watch, so the first video starts straight away.
  const player = useVideoPlayer(videoUrl(video), (p) => {
    p.loop = false;
    p.play();
  });

  // Moving to another video swaps what the player holds, and plays it.
  const loaded = useRef(video.file);
  useEffect(() => {
    if (loaded.current === video.file) return;
    loaded.current = video.file;
    player
      .replaceAsync(videoUrl(video))
      .then(() => player.play())
      .catch(() => {});
  }, [player, video]);

  useEffect(() => {
    rememberPlace(group.audience, video.file);
  }, [group.audience, video.file]);

  // At the end of a video: it's watched, and the next one starts.
  useEventListener(player, 'playToEnd', () => {
    markWatched(video.file);
    const next = nextIndex(index, videos);
    if (next !== null) setIndex(next);
  });

  const { status } = useEvent(player, 'statusChange', { status: player.status });

  // The videos are portrait: as wide as the screen allows, no taller than about half of it.
  const videoHeight = Math.min(height * 0.55, ((width - Spacing.four * 2) * 16) / 9);
  const videoWidth = (videoHeight * 9) / 16;
  const next = nextIndex(index, videos);

  return (
    <View style={styles.wrap}>
      <View style={[styles.stage, { height: videoHeight }]}>
        <VideoView
          testID="video-player"
          player={player}
          nativeControls
          fullscreenOptions={{ enable: true }}
          contentFit="contain"
          style={{ width: videoWidth, height: videoHeight }}
        />
      </View>
      {status === 'error' ? (
        <View style={styles.gap}>
          <StatusLine
            tone="attention"
            text="Couldn’t play this video. Check your connection and try again."
          />
          <Pressable
            accessibilityRole="link"
            onPress={() => {
              Linking.openURL(videoUrl(video)).catch(() => {});
            }}
            style={styles.textLink}>
            <ThemedText type="small" style={{ color: theme.tint }}>
              Open it in your browser instead
            </ThemedText>
          </Pressable>
        </View>
      ) : null}

      <View style={styles.gap}>
        <ThemedText type="small" themeColor="textSecondary">
          {`Video ${index + 1} of ${videos.length} · ${video.length}`}
        </ThemedText>
        <ThemedText type="smallBold" accessibilityRole="header">
          {video.title}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {video.detail}
        </ThemedText>
      </View>

      {videos.length > 1 ? (
        <View style={styles.buttons}>
          <View style={styles.button}>
            <Button
              title="Previous"
              variant="secondary"
              disabled={index === 0}
              onPress={() => setIndex(index - 1)}
            />
          </View>
          <View style={styles.button}>
            <Button title="Next" disabled={next === null} onPress={() => next !== null && setIndex(next)} />
          </View>
        </View>
      ) : null}
      {next !== null ? (
        <ThemedText type="small" themeColor="textSecondary">
          {`Up next: ${videos[next].title}. It starts when this one ends.`}
        </ThemedText>
      ) : null}

      {videos.length > 1 ? (
        <Card style={styles.list}>
          <ThemedText type="smallBold">In this playlist</ThemedText>
          {videos.map((item, i) => {
            const playing = i === index;
            const watched = progress.watched.includes(item.file);
            return (
              <Pressable
                key={item.file}
                accessibilityRole="button"
                accessibilityState={{ selected: playing }}
                accessibilityLabel={`${i + 1}. ${item.title}${playing ? ', playing now' : watched ? ', watched' : ''}`}
                onPress={() => setIndex(i)}
                style={({ pressed }) => [
                  styles.row,
                  (pressed || playing) && { backgroundColor: theme.backgroundSelected },
                ]}>
                <ThemedText type="small" themeColor="textSecondary" style={styles.number}>
                  {i + 1}
                </ThemedText>
                <View style={styles.rowText}>
                  <ThemedText type={playing ? 'smallBold' : 'small'}>{item.title}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {playing ? `Playing now · ${item.length}` : watched ? `Watched · ${item.length}` : item.length}
                  </ThemedText>
                </View>
                {watched && !playing ? (
                  <Icon name="check-circle" size={18} color={theme.textSecondary} />
                ) : null}
              </Pressable>
            );
          })}
        </Card>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: Spacing.three,
  },
  stage: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#000000',
    borderRadius: 12,
    overflow: 'hidden',
  },
  gap: {
    gap: Spacing.half,
  },
  buttons: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  button: {
    flex: 1,
  },
  list: {
    gap: Spacing.one,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 44,
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.one,
    borderRadius: 8,
  },
  number: {
    width: 22,
    textAlign: 'right',
  },
  rowText: {
    flex: 1,
  },
  textLink: {
    minHeight: 44,
    justifyContent: 'center',
  },
});
