import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { CardGrid } from '@/components/columns';
import { HomeCardView, SECTION_CARDS } from '@/components/home/cards';
import { FeatureCard } from '@/components/home/feature-card';
import { BackToToday, SectionTitle, TabHeader } from '@/components/home/tab-header';
import { PictureCircle, useMyPictureEmoji } from '@/components/picture-circle';
import { SafeguardingContactsCard } from '@/components/safeguarding';
import { Screen } from '@/components/screen';
import { StatusLine } from '@/components/status-line';
import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui';
import { BrandFonts, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { isMinor } from '@/lib/age';
import { useAuth } from '@/lib/auth';
import { useFeature, useOwnClubLogo } from '@/lib/club';
import { useClubChoice } from '@/lib/club-choice';
import { guideLinks, type GuideLink } from '@/lib/guides';
import { useHome } from '@/lib/home';
import { canPickPictureEmoji, CLUB_LOGO_PICTURE } from '@/lib/picture-emoji';
import { rolesOf } from '@/lib/roles';
import { useVideoGroups } from '@/lib/use-videos';
import { videoCount, videosDetail } from '@/lib/videos';

/**
 * Me, opened from the member's name on Today (it has no button in the tab
 * bar since 17 December 2026): the member's own records, their tasks, who to talk to
 * about a child's safety, the user guide for each of their roles and the video tutorials, and their
 * account. Anything of theirs that has no hub to live in lands here too, so
 * nothing they could reach before is lost.
 */
export default function MeScreen() {
  const home = useHome();
  const { profile, session, signOut, paused } = useAuth();
  const { switchClub, club } = useClubChoice();
  // Paused roles count: a coach waiting on a check still reads the coaches' guide.
  const guides = profile
    ? guideLinks(club?.code, [...rolesOf(profile), ...(paused?.roles ?? [])])
    : [];
  // The tip about AI assistants is for adults: most assistants are for people
  // 18 and over, and the app doesn't send a child to another service.
  const adult = !!profile && !isMinor(profile.date_of_birth, profile.under_17);
  // Admins always see the videos; members once an admin turns them on.
  const { groups: videos } = useVideoGroups();
  const cards = home.cards('me');
  const tiles = cards.filter((card) => !SECTION_CARDS.includes(card));
  const sections = cards.filter((card) => SECTION_CARDS.includes(card));
  const tasks = home.personalTasks.length;
  const picture = useMyPictureEmoji();
  const canPick = canPickPictureEmoji(profile, useFeature('pictureEmojiUnder18'));
  const clubLogo = useOwnClubLogo();

  return (
    <Screen
      tab
      wide
      showVersion
      refreshing={home.refreshing}
      onRefresh={home.onRefresh}
      header={
        <TabHeader>
          <BackToToday />
        </TabHeader>
      }>
      <ThemedText style={styles.title} accessibilityRole="header">
        Me
      </ThemedText>
      <View style={styles.whoRow}>
        <PictureCircle emoji={picture} size={56} />
        <View style={styles.who}>
          <ThemedText style={styles.name} numberOfLines={2}>
            {profile?.full_name || profile?.preferred_name || session?.user.email || home.name}
          </ThemedText>
          {home.roles ? (
            <ThemedText type="small" themeColor="textSecondary">
              {home.roles}
            </ThemedText>
          ) : null}
        </View>
      </View>

      <CardGrid gap={Spacing.two}>
        <FeatureCard
          icon="user"
          title="Your details"
          detail="Your name, contact details and notifications"
          onPress={() => router.push('/my-details')}
        />
        {/* Under 18s only once the club turns on their switch (UI-13). */}
        {canPick ? (
          <FeatureCard
            icon="smile"
            title="Your picture"
            detail={
              picture === CLUB_LOGO_PICTURE
                ? 'The club’s logo beside your name. Change it or take it away.'
                : picture
                  ? `${picture} beside your name. Change it or take it away.`
                  : clubLogo
                    ? 'Pick an emoji or the club’s logo to show beside your name'
                    : 'Pick an emoji to show beside your name'
            }
            onPress={() => router.push('/my-picture')}
          />
        ) : null}
        {tiles.map((card) => (
          <HomeCardView key={card} card={card} />
        ))}
        <FeatureCard
          icon="check-circle"
          title="Your tasks"
          detail={tasks > 0 ? `${tasks} to do` : 'Your own list of things to remember'}
          onPress={() => router.push('/tasks')}
        />
      </CardGrid>

      {sections.map((card) => (
        <HomeCardView key={card} card={card} />
      ))}

      <View style={styles.section}>
        <SectionTitle>Safety</SectionTitle>
        <FeatureCard
          icon="shield"
          title="Raise a concern"
          detail="Worried about a child, or something someone said or did? Tell the club safely. If a child is in danger now, call 000."
          onPress={() => router.push('/concern/new')}
        />
        <SafeguardingContactsCard />
      </View>

      {guides.length > 0 ? (
        <View style={styles.section}>
          <SectionTitle>Help</SectionTitle>
          {/* First in Help: a video shows a whole job at a glance (Matt, 7 December 2026). */}
          {videos.length > 0 ? (
            <FeatureCard
              icon="video"
              title="Video tutorials"
              detail={videosDetail(videoCount(videos))}
              onPress={() => router.push('/video-tutorials')}
            />
          ) : null}
          <CardGrid gap={Spacing.two}>
            {guides.map((guide) => (
              <FeatureCard
                key={guide.role}
                icon="book-open"
                title={guide.title}
                detail="Made for reading on your phone. Opens in your browser, with a version to print."
                onPress={() => {
                  Linking.openURL(guide.url).catch(() => {});
                }}
              />
            ))}
          </CardGrid>
          {adult ? <AiAssistantTip guides={guides} /> : null}
        </View>
      ) : null}

      <View style={styles.section}>
        <SectionTitle>Account</SectionTitle>
        <CardGrid gap={Spacing.two}>
          {/* Delete account lives inside My account, away from Switch club and
              Sign out, so it can't be tapped for one of them. */}
          <FeatureCard
            icon="settings"
            title="My account"
            detail="How you sign in, and deleting your account"
            onPress={() => router.push('/my-account')}
          />
          <FeatureCard icon="repeat" title="Switch club" onPress={switchClub} />
          <FeatureCard icon="log-out" title="Sign out" onPress={signOut} />
        </CardGrid>
      </View>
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
      <ThemedText type="smallBold">Ask an AI assistant</ThemedText>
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
  whoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  who: {
    flex: 1,
    gap: Spacing.half,
  },
  title: {
    fontFamily: BrandFonts.extraBold,
    fontSize: 26,
    lineHeight: 32,
  },
  name: {
    fontFamily: BrandFonts.extraBold,
    fontSize: 22,
    lineHeight: 28,
  },
  section: {
    gap: Spacing.two,
  },
  // Tall enough to tap.
  textLink: {
    minHeight: 44,
    justifyContent: 'center',
  },
});
