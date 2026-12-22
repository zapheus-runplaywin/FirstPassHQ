import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet } from 'react-native';

import { FeatureCard } from '@/components/home/feature-card';
import { RowGroup } from '@/components/row-group';
import { Screen } from '@/components/screen';
import { StatusLine } from '@/components/status-line';
import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import { isMinor } from '@/lib/age';
import { useAuth } from '@/lib/auth';
import { useClubChoice } from '@/lib/club-choice';
import { guideLinks, type GuideLink } from '@/lib/guides';
import { rolesOf } from '@/lib/roles';
import { useVideoGroups } from '@/lib/use-videos';
import { videoCount, videosDetail } from '@/lib/videos';

/**
 * Help, opened from its row in Me: the video tutorials, the user guide for
 * each of the member's roles and, for adults, the AI-ready copy of each.
 */
export default function HelpScreen() {
  const { profile, paused } = useAuth();
  const { club } = useClubChoice();
  // Paused roles count: a coach waiting on a check still reads the coaches' guide.
  const guides = profile
    ? guideLinks(club?.code, [...rolesOf(profile), ...(paused?.roles ?? [])])
    : [];
  // The tip about AI assistants is for adults: most assistants are for people
  // 18 and over, and the app doesn't send a child to another service.
  const adult = !!profile && !isMinor(profile.date_of_birth, profile.under_17);
  // Admins always see the videos; members see the ones for their roles.
  const { groups: videos } = useVideoGroups();

  return (
    <Screen>
      <RowGroup>
        {/* First in Help: a video shows a whole job at a glance (Matt, 7 December 2026). */}
        {videos.length > 0 ? (
          <FeatureCard
            icon="video"
            title="Video tutorials"
            detail={videosDetail(videoCount(videos))}
            onPress={() => router.push('/video-tutorials')}
          />
        ) : null}
        {guides.map((guide) => (
          <FeatureCard
            key={guide.role}
            icon="book-open"
            title={guide.title}
            onPress={() => {
              Linking.openURL(guide.url).catch(() => {});
            }}
          />
        ))}
      </RowGroup>
      {guides.length > 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          {guides.length === 1 ? 'The guide opens' : 'The guides open'} in your browser, made for
          reading on your phone, with a version to print.
        </ThemedText>
      ) : null}
      {adult && guides.length > 0 ? <AiAssistantTip guides={guides} /> : null}
    </Screen>
  );
}

type Copy = { role: string; state: 'copying' | 'copied' | 'failed' } | null;

/**
 * The tip to ask an AI assistant: one tap copies the AI-ready version of a
 * guide (its words as plain text), ready to paste into the assistant. A text
 * file opened in a phone's browser is hard to select and copy, so the app
 * fetches it and copies it itself. The guide's phone page has the same
 * button, and one to share the guide as a file.
 */
function AiAssistantTip({ guides }: { guides: GuideLink[] }) {
  const theme = useTheme();
  const [copy, setCopy] = useState<Copy>(null);

  const copyGuide = async (guide: GuideLink) => {
    setCopy({ role: guide.role, state: 'copying' });
    try {
      const response = await fetch(guide.textUrl);
      if (!response.ok) throw new Error(`guide ${response.status}`);
      await Clipboard.setStringAsync(await response.text());
      setCopy({ role: guide.role, state: 'copied' });
    } catch {
      setCopy({ role: guide.role, state: 'failed' });
    }
  };

  return (
    <Card>
      <ThemedText type="cardTitle">Ask an AI assistant</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        Rather ask than read? Copy the AI-ready version of your guide, paste it into an AI
        assistant you use, and ask it how to do something in the app. Keep real names and
        details out of your questions.
      </ThemedText>
      {guides.map((guide) => (
        <Pressable
          key={guide.role}
          accessibilityRole="button"
          accessibilityLabel={`Copy the AI-ready version of the ${guide.title.toLowerCase()}`}
          disabled={copy?.state === 'copying'}
          onPress={() => copyGuide(guide)}
          style={styles.textLink}>
          <ThemedText type="small" style={{ color: theme.tint }}>
            Copy the AI-ready guide for {guide.readers}
          </ThemedText>
        </Pressable>
      ))}
      {copy?.state === 'copying' ? <StatusLine text="Copying…" /> : null}
      {copy?.state === 'copied' ? (
        <StatusLine
          tone="done"
          text="Copied. Open your AI assistant, paste, and ask your question."
        />
      ) : null}
      {copy?.state === 'failed' ? (
        <StatusLine
          tone="attention"
          text="Couldn’t copy the guide. Check your connection and try again."
        />
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  // Tall enough to tap.
  textLink: {
    minHeight: 44,
    justifyContent: 'center',
  },
});
